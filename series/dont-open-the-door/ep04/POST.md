# Don't Open The Door, Part 4 ("Never Dark"): Upload Kit

**File:** `final/dont-open-the-door-ep04.mp4`, the master export: 1080x1920, 30 fps, H.264 with AAC 48 kHz stereo, 2422 frames = 80.7 s. The runtime is over the ~75 s guide, which you accepted. Upload the copy that passes the step 6 QA (section 0), and upload that same file to TikTok and to YouTube. Never upload a TikTok download anywhere, because it carries a watermark.

**Like goal:** 1,000 likes for Part 5, with a deadline. The video says it out loud ("Hit one thousand likes for part five. Before it keeps Brody."), and its end card says **1K LIKES = PART 5**. Replace **[DAY]** below (lowercase **[day]** in the TikTok captions) with the deadline, about 72 hours after you post. For example, post Tuesday evening and set the deadline for Friday. Likes on either platform count.

---

## 0. Gate: don't post until these are true

- [ ] **Part 5 is written before Part 4 posts.** At least the full narration and a beat outline must exist, so the promise is real (Series Bible, section 12, rule 1; house rules, step 8). There is no `ep05/` folder yet.
- [ ] **The 1K goal still passes the bible's check** (section 12). Use Part 3's real numbers from the better platform:
  - Take Part 3's likes at 48 hours x 1.25, then round down to a tier (100 / 250 / 500 / 1K / 2.5K ...).
  - If Part 3 missed its goal, you may keep 1K or drop one tier, to 500. If Part 3 hit 1K in under 24 hours, 2.5K is allowed.
  - Never set the goal above 2x Part 3's total likes. If Part 3 has fewer than 500 likes in total, 1K is not allowed.
  - If the check gives a different goal, change the spoken CTA and the end card before posting. `src/data.py` (CTA_ALTERNATES) has matching lines at the same timing, and every one keeps "Before it keeps Brody.":
    - 500: "Hit five hundred likes for part five." with the card **500 LIKES = PART 5**
    - 250: "Hit two hundred fifty likes for part five." with **250 LIKES = PART 5**
    - 2.5K: "Hit twenty-five hundred likes for part five." with **2.5K LIKES = PART 5**
  - Re-voice that one line and re-export. Never post a video whose card disagrees with the caption, and never move the goal after posting.
- [ ] **You know Part 3's result:** did it reach its goal by its deadline? Pick the matching status line, **A** or **B**, in both the TikTok caption and the YouTube description below. If Part 3 went out with a goal other than 1K, put its real number in the status line.
- [ ] **The deadline [DAY] is filled in everywhere:** the TikTok caption, the YouTube description and the pinned comment.
- [ ] **"SnackSprint" is still a made-up name.** Search the app stores and the web again before posting. In Part 4 the name is **spoken**: the copy says "SnackSprint." at 1:02.2, with the purple caption SNACKSPRINT. In Part 1 it was only shown on the phone card. If a real app or trademark now uses the name:
  - switch to the backup name, **GrubGoblin**;
  - re-voice that one GUEST-DRIVER sentence (the DRIVER voice's exact render plus the wall muffle, as `src/data.py` says) and fix its caption;
  - re-export, and ask before changing anything already posted.

  Part 4's phone shows no app name: the notification is only "Your nuggets were delivered." with the 5:21 AM stamp.
- [ ] **The file is the QA'd master.** It's `final/dont-open-the-door-ep04.mp4` from this repo: 2422 frames, 80.733 s, 86,574,839 bytes, md5 `376eeb776eeba73b98ed000f55cf5c76`. The step 6 QA on that file is done (`STEP6_CHECKLIST.md`, commit 43222fa), and an independent final check after it re-measured the same file. Before posting, read that checklist's "Items I could not fix, or left as judgement calls" and decide the ones it leaves to you. If any of them makes you re-export, run the step 6 QA again on the new file and check its md5 before uploading.
- [ ] **The cover matches the video.** The cover was rendered from `scenes/ep04/S15.js` (git blob 6be778d7), `lib/ep04-set.js` (38e42fb4), `lib/ep04-shots-laund.js` (00619859) and `lib/ep04-anim-g5.js` (8778d1ec). Those were still the current files when this kit was written. If a fix changes the freeze frame, re-render the cover first (the command is at the top of `thumbnail/make_thumbnail.py`) and run the script again.

---

## 1. TikTok

**Caption** (all lowercase, short). Start with the true status line, then pick one ending. These two status lines are the ones Part 3's kit promised:

- Status line **A** (Part 3 hit its goal): `you hit 1k on part 3, so here's part 4. did brody turn around?`
- Status line **B** (Part 3 didn't): `part 3 didn't hit 1k, but you deserve to know if brody turned around. here's part 4.`

Endings:

1. `"forty nuggets for brody." real drivers walk in. part 5 at 1k likes or [day].`
2. `no deliveries after midnight. brody ordered at 2:59. part 5 at 1k likes or [day].`
3. `"bro. where's my shadow?" twenty minutes of light. part 5 at 1k likes or [day].`

For example, status line A with ending 1: `you hit 1k on part 3, so here's part 4. did brody turn around? "forty nuggets for brody." real drivers walk in. part 5 at 1k likes or [day].`

The deadline goes in the caption as well as the pinned comment, so the like goal is never an open-ended promise.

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
| Never Step Out If The Driver Calls Your Name (Part 4) | 53 |
| No Deliveries After Midnight. It Learns The Voice (Part 4) | 58 |
| Never Step Out Of The Light (Part 4) | 36 |
| My Roommate Stepped Out For His Nuggets (Part 4) | 48 |

- **The first title** follows the series' "Never ... If ..." pattern (Part 1: "Never Answer If It Knocks 3 Times (Part 1)"; Part 2: "Never Answer If You Hear Your Own Voice (Part 2)"). It says what happens: last night's driver's voice calls "Forty nuggets for Brody." and Brody steps out.
- **The second title** is rule 6 as the video's rule strip shows it, cut to fit. The full rule, "No Deliveries After Midnight. It Learns The Driver's Voice (Part 4)", is 67 characters, too long, so "Driver's" is dropped.
- **The third title** matches the cover's hook ("DON'T STEP OUTSIDE") and the line "One step past the light."
- **The fourth title** is the "My [Friend] [Did The Forbidden Thing]" pattern.

**About `#shorts`:** a vertical video of 3 minutes or less is treated as a Short automatically, so the tag is optional. If you use it, put it at the end of the description, as below.
- With `#shorts` added to the title, the first two titles are too long (61 and 66 characters).
- If you want the tag in the title, use `Never Step Out Of The Light (Part 4) #shorts` (44 characters).

**Description.** The order is the audience line, the rule and who broke it, the like goal, the disclosure, then the hashtags. Part 3's status line goes just before the goal.

```text
A horror-comedy for teens and up.

Rule six: no deliveries after midnight. It learns the driver's voice.
My roommate Brody ordered at 2:59 AM. Now it calls him in the driver's voice.

[STATUS LINE: A or B below]
PART 5 drops at 1K likes or [DAY], whichever comes first.

Original animated story and characters, made with local 3D animation and AI text-to-speech voices. No AI image or video tools were used.

#dontopenthedoor #horrorstory #scarystory #animation #shorts
```

Status lines (these are the ones Part 3's kit promised; use the true one, and never round a number up):
- **A:** `Part 3 hit 1K likes. Thank you. Here's what happened at 5:59 PM.`
- **B:** `Part 3 didn't reach 1K likes by its deadline, so here's Part 4 anyway, as promised.`

**Hashtags:** keep to the five in the description. YouTube shows the first three above the title.

**Settings:**
- **Altered or synthetic content: "No" is allowed.**
  - The picture is clearly animated: blocky 3D figures, nothing photoreal. Every voice is a stock synthetic voice, not a copy of any real person's voice.
  - Part 4's one copy voice is the made-up delivery driver's own stock voice, a fictional character. The copy plays the same render with a wall muffle.
  - Keep the description's disclosure line either way. Answer **Yes** if you ever use realistic-looking footage or a synthetic copy of a real person's voice.
- **Audience: "No, it's not made for kids."** Point every signal at teens, as for Parts 1-3:
  - the title and thumbnail read as horror;
  - the first description line is "A horror-comedy for teens and up.";
  - there are no kids, family or toy tags.

  If YouTube switches the audience to made-for-kids, comments and the pinned like-goal comment are disabled. Request a review in YouTube Studio; don't re-upload.
- **Related video:** if your upload screen offers it, link Part 3 (Part 4 starts on Part 3's freeze frame, at 5:59 PM). Part 3 links back to Part 2.
- **Subtitles:** after publishing, go to YouTube Studio, then Subtitles, then English, then **Auto-sync**. Paste the full text of `narration.txt` (Part 4's 18 lines). This gives exact closed captions and helps search.

**Metadata rule:** no game-platform name, brand or franchise in the title, description, tags, comments or cover. The series is original, so name only the series and its characters. SnackSprint is the series' own made-up app (section 0).

---

## 3. Pinned comment (post it on both platforms right after publishing)

```text
PART 5 drops at 1K likes or [DAY], whichever comes first. TikTok or YouTube, whichever gets there first counts.
It called him by name, in last night's driver's voice. Real drivers walk in. Whose fault is it: Milo's, one second late at the door, or Brody's, for ordering at 2:59 in Part 1?
```

Both answers are in the video. Let the comments argue it out:
- **Brody's case:** the rule 6 strip (1:06.8-1:11.0) says why the order counts ("No deliveries after midnight. It learns the driver's voice."). "Last night, to our front door." (0:38.5) says where it heard him.
- **Milo's case:** on "walk in" (about 1:10) his arm shoots in for the door as it swings shut.

**Two replies to seed in the first hour** (as replies to your pinned comment, not extra pinned comments):
- **Pause-bait:** `Pause at 0:37.5 and read Brody's notification. Look at the time. Who was at our door at 5:21 AM?`
  - The full notification, "Your nuggets were delivered.", is on screen from 0:37.50 to 0:38.13, with its **5:21 AM** stamp from 0:36.93.
  - That is after midnight, at their front door, while Brody was asleep and Milo kept quiet. It is where it heard the driver.
  - The video says it only once ("Last night, to our front door."), so the comments get to put it together.
- **Rule logic:** `A laundromat is a room full of doors. Can it use the machines?` The video leaves this open on purpose. Don't answer it.

**Comment fuel built into the video** (reply to these, don't explain them):
- **"Bro. That's my room."** (0:10): Brody turns round, sees a monster in his doorway, and is offended about his room.
- **"Remote batteries. Twenty minutes, maybe."** (0:12): Part 3's TV-remote batteries are now the clock. "Then we leave."
- **"I'll bring my laundry."** (0:25): fleeing a monster with twenty minutes of light, Brody packs.
- **"Bro. Where's my shadow?"** (0:34): the laundromat has not one dark corner, not even under him. This is the clue to the whole episode.
- **"Forty more. To here."** (0:40): his first move with a charged phone is to reorder, to the laundromat.
- **The dryer kept tumbling the whole time.** So was it ever close?
- **The captions went purple on "SnackSprint."** (1:02): you knew before Brody did. The copy's captions are always purple, and Brody still says "That's my nuggets!"
- **"Real drivers walk in."** (1:09): the line that names the rule-break, over the rule 6 strip.
- **RULES BROKEN: 4** (1:15): the tally ticks on "gone", with no stamp and no sound. All four rule-breaks are Brody's.
- **5:59 PM to 6:23 PM:** Part 4 starts on Part 3's freeze, and twenty-four minutes later Brody is gone.
- **Quotable lines:** "Bro. That's my room.", "I'll bring my laundry.", "Bro. Where's my shadow?", "Forty more. To here.", "Real drivers walk in.", "One step past the light."

**Keep these to yourself** (heart the theories, never confirm or deny):
- Where Brody is, whether he's OK, and whether Milo gets him back (Part 5).
- Where last night's nuggets are (a later part).
- Whether it can use the machines.
- How the plan's "one second of dark" would be made. If anyone points at something on the laundromat's back wall, heart it and say nothing.

---

## 4. Cover and thumbnail

**Ready-made cover (use this first): `thumbnail/part4-thumbnail.jpg`** (1080x1920, 0.66 MB, 4:4:4 JPG). `part4-thumbnail.png` is the same picture, lossless.

**How it was made:**
- It's a fresh **local three.js render** of the video's last shot, S15, at the frame the video freezes on (1:16.0, S15's last frame).
- The camera sits where the video's camera does. The lens is narrowed from 74 to 60 degrees and aimed a little higher, so the slide is bigger and the lit storefront above it takes the hook.
- There is no lens shift. A lens shift would show the unbuilt black above the set, which the video never shows.
- It was graded and lettered locally. It is **not AI-generated** and not a frame grab.

**The picture:**
- 6:23 PM, low on the sidewalk outside the laundromat: the shut glass door with its push bar and the lit laundromat behind the glass.
- The white light lies on the concrete up to a clean edge, with the black street below.
- Exactly on that line lies one green slide on its side, half in the light, inside a red ring.
- Nobody is in frame and nothing of the monster is in it: just Brody's slide, which is all that's left of him.

**Text:**
- **DON'T STEP** (red) / **OUTSIDE** (white). This is the rule-break in the series' "DON'T ..." voice (Part 1: DON'T OPEN IT; Part 2: DON'T ANSWER; Part 3: DON'T TURN AROUND).
- Unlike Part 3's hook, it is not a line spoken in the video. It says what the video shows from 1:06.8 to 1:16: Brody goes out the door and "One step past the light. Brody is gone."
- A yellow **PART 4** badge sits under the hook, at the left. There is no head in the frame to keep it off.
- The video's freeze draws a red circle round the slide, and the cover rings the same slide.

**Why this picture:**
- At the 120x213 feed size it reads best of the four candidates: one saturated green shape in a red ring, on a white line with only black under it, under DON'T STEP OUTSIDE.
- It is the frame the end card asks the likes over ("Before it keeps Brody.").
- It sits beside the Part 1-3 covers: a dark frame, a red and white DON'T hook, a yellow badge and a red ring. It is also the first cover without Brody, because only his slide is left.
- One honest caveat: the lit concrete is brighter than the slide. It is "the light", so it was taken down about 1.4 stops rather than turned grey. The slide leads by colour: it is the most saturated thing in the picture by far, with the ring round it and black right under it.

**Checks:**
- The TikTok 3:4 profile-grid crop, the Shorts title bar over the bottom 20%, and the 180x320 and 120x213 feed sizes were all checked (`thumbnail/part4-thumbnail-previews.png`).
- `make_thumbnail.py`'s own checks pass: 23 PASS, 0 FAIL.

**Using it:**
- Upload it as the TikTok cover, and as the YouTube Shorts custom thumbnail where your app offers one (availability varies). Otherwise use the frame-picker fallbacks below.
- The four concepts that were scored are in `thumbnail/candidates-sheet.jpg`. Rebuild the cover with `thumbnail/make_thumbnail.py`.

**If you can only pick a frame:**
- **YouTube Shorts frame picker: 1:15.9.** It is the last clean frames before the freeze (1:15.77-1:16.00):
  - in the video's own framing, which is wider than the cover's: the laundromat's door and the lit concrete at the top, the green slide on the edge of the light, and the black street filling the rest;
  - no caption, and only the small top label, the 6:23 PM clock and the tally RULES BROKEN: 4 along the top;
  - from 1:16.03 on, the red flash, the red circle and the "1K LIKES = PART 5" card cover the middle of the frame.
- **TikTok cover editor:** the same 1:15.9 frame, with cover text in the middle of the frame, over the black street below the slide:
  - **DON'T STEP OUTSIDE** (white with a black stroke, "DON'T STEP" in red);
  - **PART 4** (yellow) under it.

**Cover rules:** no platform logos, no fake "live" or "breaking" badges, and nothing that doesn't happen in the video.

---

## 5. AI disclosure

- **What was used:**
  - The picture is local 3D animation rendered on a home computer (three.js).
  - The voices are AI text-to-speech, run offline with stock voices. The music and sound effects were synthesized locally.
  - **No AI image or video tools** were used, and no real person's voice was cloned or imitated. The "driver's voice" is the series' own made-up driver, a stock voice.
  - The cover is a local render of the same scene, graded and lettered locally.
- **TikTok:** turn the AI-generated content setting **ON** for every episode.
- **YouTube:** "No" to altered or synthetic content is allowed for clearly animated content with stock synthetic voices (section 2). Answer "Yes" for realistic footage or a synthetic copy of a real person's voice.
- **Every description** carries this line (it's already in the description above): "Original animated story and characters, made with local 3D animation and AI text-to-speech voices. No AI image or video tools were used."

---

## 6. Posting checklist

**Before upload**
- [ ] Watch it full screen on a phone, start to end and once around the loop. "Before it keeps Brody." at the end should hand over to frame 1's bulb buzz and "Brody is turning around." at the start.
- [ ] The end card says **1K LIKES = PART 5** and the voice says "one thousand". The caption, description and pinned comment all say 1K, with the same **[DAY]**.
- [ ] The file is `final/dont-open-the-door-ep04.mp4` from this repo, the QA'd master (section 0).

**Upload**
- [ ] Both copies go up on the same day, from the master, in the same evening slot as Parts 1-3.
- [ ] TikTok: the caption (status line + ending), 5 hashtags, AI-generated content ON, and the cover set.
- [ ] YouTube:
  - a title of 60 characters or fewer;
  - the description with the status line, the deadline and the disclosure line;
  - "not made for kids";
  - the thumbnail set;
  - Part 3 linked as the related video, if offered.
- [ ] The pinned comment is posted on both platforms with the real deadline.
- [ ] The YouTube Studio Auto-sync subtitles are pasted from `narration.txt`.
- [ ] Part 3's pinned comment is updated (section 7).

**First hour**
- [ ] Seed the two replies (section 3) under the pinned comment.
- [ ] Reply to as many comments as you can, especially theories and "whose fault" comments.
- [ ] Heart the best theories. Don't confirm or deny any of them.
- [ ] Note the likes and views at 24 h and 48 h on both platforms. Part 5's goal comes from the 48 h number (Series Bible, section 12).

---

## 7. Announcements (honest in every case)

**When Part 4 goes up, update Part 3's pinned comment:**
- Part 3 hit its goal: `You hit 1K. Part 4 is up now.`
- Part 3 missed it: `We didn't hit 1K, but you waited long enough. Part 4 is up now.`

**Part 5, later (pick the true one):**
- **A. Goal hit before the deadline**
  - Update Part 4's pinned comment: `You hit 1K. Part 5 is up now.`
  - Part 5 caption (TikTok): `you hit 1k on part 4, so here's part 5. where did brody go?`
  - Part 5 description line (YouTube): `Part 4 hit 1K likes. Thank you. Here's what happened at 6:23 PM.`
- **B. Deadline reached, goal not hit**
  - Update Part 4's pinned comment: `We didn't hit 1K, but you waited long enough. Part 5 is up now.`
  - Part 5 caption (TikTok): `part 4 didn't hit 1k, but you deserve to know where brody went. here's part 5.`
  - Part 5 description line (YouTube): `Part 4 didn't reach 1K likes by its deadline, so here's Part 5 anyway, as promised.`
- **C. Optional progress update before the deadline** (only with real numbers): `We're at [exact current number] likes. Part 5 drops at 1K or [DAY], whichever comes first.`

**Never:**
- Say a goal was hit when it wasn't, or round a count up.
- Buy likes or use bots.
- Offer anything in exchange for likes, or do "like for like".
- Post Part 5 later than the stated deadline.
- Move the goal after posting. Change it only for the *next* episode.
