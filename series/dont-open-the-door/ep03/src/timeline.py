#!/usr/bin/env python3
"""Build edit/timeline.json for Part 3 (story v3, "It Looks Back"): the picture cut list every later step renders from
(one rendered clip per segment, plus the edit-made black and freeze), every cut with its episode time and frame, and
every SYNC EVENT, i.e. each moment where picture and sound must land together (the latch, the curl, the creep, the
sprint, the jam and the rip, the dawn, the blinks, the fall, the B15 set piece, the beam, the scare peak, the turn...).

    python3 series/dont-open-the-door/ep03/src/timeline.py

Story v3 (creator-approved): new dialogue and explanation in the SECOND HALF only (B13-B18), the runtime 74.48 ->
86.67 s. B01-B12 (f0-f1072: S01 ... S12) are FINISHED: their segments, cuts and events are asserted to be exactly v2's
(FINISHED below; their clips are never re-rendered). From S13 on everything is re-timed to the v3 voice track, and one
appearance is new: S05d (S05 at sunset in B14, 'When the light goes, it moves.'), lettered 'd' so S05a/b/c keep their ids.

Inputs (never hand-edit the output; re-run this after any of them changes):
  ../audio/timing.json        the measured beat starts/ends (story_version 3) and the runtime (86.67 s)
  ../beats.json               each beat's shots, its planned segments (word or time) and the freeze flag (src/build.py)
  ../audio/word_times.json    measured word starts/ends per line (episode seconds)
  ../storyboard/frames.json   'beat_sheet': per beat, the approved stills on screen and each one's span in the beat
                              ('black_to' = the picture holds full black until then; 'variant' = a second framing of
                              the setup: fix 6's S19 close; 'new_stills' = v3 moments with no still yet, to render
                              from the animated segment; 'stand_in' = the span shows another still of the setup until
                              its own is rendered); 'frames': each still's beat + t ('rerender' = its moment moved)

Segments: every appearance of a setup is one segment (a setup used more than once gets ids S05a, S05b, ...; its scene
module receives params.seg 'a'/'b'/'c'/'d' and params.segment = the id; SEG_LETTERS pins a letter where a new
appearance must not rename the existing ones). Continuous takes across beats are ONE segment (S06c B06-B07, S11
B10-B11, S13 B12-B13, S10b B13-B14). kind: 'clip' (rendered by tools/storyboard/animate.js via
tools/storyboard/render_timeline.py into render/clips/<ID>.mp4), 'black' (B15's 1.0 s of true black, made in the edit)
or 'freeze' (B19: the S19c clip's LAST frame held to the end, made in the edit). Edit-made segments carry frozen: true,
so render_timeline.py skips them; their frames still count. The episode is ceil(86.67 * 30) = 2601 frames (86.700 s):
the freeze absorbs the extra 0.03 s and the mix is padded with 30 ms of silence. Frame math (frame-exact, no gaps, no
overlaps, asserted): frame0 = round(start*30), frame1 = round(end*30), frames = frame1 - frame0; local time of frame i =
i/30, measured from the segment's FIRST FRAME (frame0/30, which can sit up to half a frame off the beat time). An
animator's episode time is epT = frame0/30 + local t (lib/ep03-guest-pose.js poses the monster from it).
Each segment lists 'beats': the beat-local time of its local 0 ('beat_t0': beat_t = local + beat_t0) for every beat it
covers, so a module that times itself in beat seconds (setupStateP3 / p3State(beat, t)) can convert; 'stills': the
approved frames it must pass through (local time and frame); 'new_stills' (v3): the new moments to render a still of;
'fixes': the approved look fixes it carries; 'monster': where the monster is and what it does in it (the phase names
of ep03-guest-pose.js guestPhase). The top-level 'v3' block says which segments are UNCHANGED, RE-TIMED or NEW.

Cuts: an in-beat cut comes from the beat_sheet span (the wordless B06 times and B15's action times are beats.json's),
except where CUT_RULES puts it on a spoken word or in a word gap (asserted: no cut frame lands inside a measured word;
a cut 'on' a word sits on the last frame boundary at or before its onset, so the picture leads the word by < 1 frame).
The beat_sheet must agree with the result within half a frame (asserted), so the storyboard docs match this file.
'near_cut_lines' (THE CREATOR'S RULE): every voice line that ends less than 0.1 s before the next cut, whole episode
(and, apart, any line a cut lands inside, between two of its words).

Events: (id, anchor, picture, sound). Anchors: (beat, seconds) = beat start + seconds, snapped to its frame (t is that
frame's time, so the sound lands on the picture's frame); (beat, 'word') = that word's measured onset; (beat, 'word',
+s) = onset + s; (beat, 'word', 'end', +s) = the word's measured end + s; ('@', SEG, n) = frame n of segment SEG.
Word-anchored events follow the voice track automatically. A picture text starting with '(edit only)' is an overlay,
stamp, clock, strip, caption, black or freeze made in the edit: nobody animates it (edit_only: true). The sound step
places its effects at the SAME event times, so picture and sound stay in sync by construction. 'plan' notes where the
step-3 state (lib/ep03-set.js), a still or a doc timed the moment differently: this file (the locked script + the
measured audio) wins. 'disagreements' lists every such conflict found while building it.
"""
import json
import math
from pathlib import Path

HERE = Path(__file__).resolve().parent
EP = HERE.parent
FPS = 30
SIZE = (1080, 1920)
EPISODE_FRAMES = 2601  # ceil(86.67 * 30): asserted below
STORY_VERSION = 3

# In-beat cuts placed on a word, keyed (beat, still file, variant). 'before': the last frame boundary at or before the
# word's onset (the cut 'on' that word); 'gap': the frame nearest the midpoint of the silence between two words.
CUT_RULES = {
    ('B02', 'S04.png', None): ('before', "It's"),
    ('B05', 'S06.png', None): ('before', 'The'),
    ('B08', 'S09-punch.png', None): ('before', 'small'),
    ('B11', 'S12.png', None): ('before', 'Pitch'),
    ('B13', 'S10-blink.png', None): ('before', 'It'),        # 0.42 s after Brody's 'leave.'
    ('B14', 'S14-mid.png', None): ('before', 'Up'),          # S10b holds through 'All day, the light holds it.'
    ('B14', 'S05-b14.png', None): ('before', 'When'),        # S05d (its own still since V3A), 0.42 s after 'down.'
    ('B17', 'S19.png', 'close'): ('gap', 'anyway.', 'Light'),   # fix 6, v3: in the 0.42 s gap before 'Light'
    ('B18', 'S19-b18.png', None): ('before', "Don't"),
}

# A setup's appearance whose letter is pinned (setup, first beat) -> letter: S05 at sunset in B14 is NEW in v3 and
# comes before B15's S05c in story order; 'd' keeps S05a/S05b/S05c (and their finished/approved clips) valid.
SEG_LETTERS = {('S05', 'B14'): 'd'}

# B01-B12 are finished (v2 = v3, byte for byte): these segments must come out with exactly these frames (asserted), and
# their cuts and events exactly as v2 (checked against the v2 timeline.json by the v3 diff in the step's scratch).
FINISHED = {'S01': (0, 15), 'S02a': (15, 58), 'S03a': (58, 101), 'S04': (101, 158), 'S02b': (158, 229),
            'S05a': (229, 311), 'S03b': (311, 366), 'S06a': (366, 406), 'S07': (406, 454), 'S05b': (454, 499),
            'S06b': (499, 550), 'S06c': (550, 613), 'S08a': (613, 695), 'S09a': (695, 759), 'S09b': (759, 786),
            'S10a': (786, 868), 'S11': (868, 975), 'S12': (975, 1073)}
# v2's frames for the re-timed segments (for the report: what moved, and which v2 clip is still usable as is)
V2_FRAMES = {'S13': (1073, 1216), 'S10b': (1216, 1270), 'S14': (1270, 1397), 'S15': (1397, 1442), 'S16a': (1442, 1490),
             'S17': (1490, 1541), 'S18': (1541, 1607), 'S16b': (1607, 1643), 'S05c': (1643, 1673),
             'BLACK': (1673, 1703), 'S08b': (1703, 1818), 'S19a': (1818, 1934), 'S19b': (1934, 2010),
             'S20': (2010, 2045), 'S19c': (2045, 2087), 'FREEZE': (2087, 2235)}

# The six look fixes the creator approved for this step (step-3 review). Per segment below ('fixes').
FIXES = {
    1: "S08 -> S09 crossed the 180-degree line: S09 is re-blocked so the monster stays frame RIGHT (as in S08) and Brody "
       "limbos out to frame LEFT, his grin readable at 3/4 (not his back). S10 (on the lens axis) is the neutral shot "
       "that may carry the switch to the kitchen side where S11, S13 and S15 sit.",
    2: "S04 (cut on 'It's'): a dark side-on two-shot where the stooped shape clearly towers over a small Brody (its "
       "head, peephole and casing grip readable). S05b (B06 1.6-3.1 s): its fingers and Brody's grin in ONE frame, so "
       "'an inch closer' can be judged; his grin readable at phone size.",
    3: "S05c (B15 8.2-9.2 s): sunlit gray fingers (separate fingers and joints), the strip a band of warm light across "
       "them and the casing, not an emissive orange bar.",
    4: "S08a: the monster's head clear of the fridge outline, against a contrasting background. S09b (the punch on "
       "'small'): a bare putty-gray forearm past a too-short navy cuff in the same frame as the strained buttons.",
    5: "S19c (B18 from 'Don't'; v3: the turn starts on 'behind'): Brody's head AND shoulders turn and his shadow's "
       "edge visibly creeps toward its fingers, the gap about 60 px -> 48 px -> 28 px at 1080 wide, never 0 (step-4 "
       "fix phase restage: ~51 -> ~35 -> ~20 px, never under 20 px).",
    6: "B17: a second appearance of S19 (S19b), a tighter 3D lens (not a crop) on its fingers and the edge of Brody's "
       "shadow, cut in the gap before 'If' and held to B17's end; the frozen pose and light the same as S19 wide (v3: "
       "the cut moves to the gap before 'Light', so the close carries 'Light holds it. Shadows don't.' too).",
}
SEG_FIXES = {'S04': [2], 'S05b': [2], 'S05d': [3], 'S05c': [3], 'S08a': [4], 'S09a': [1], 'S09b': [1, 4], 'S19b': [6],
             'S19c': [5]}

# The peephole lid per frame of a blink (1 = open), as lib/ep03-guest-pose.js LID (the self-test checks it).
BLINK_LID = [0.45, 0.1, 0, 0, 0.1, 0.45]
# v3.1, Brody's tells (no lip-sync, creator-approved): the segment-local frames the shot modules key them on, asserted
# against the words below. S13.js A13.lower0 / lower1: the hands leave his mouth on 'Then' and are down on 'leave'.
# S14.js NOD: the chin nod on 'Bro.' (from rest after from_local, the peak, settled before 'The').
BRODY_CUES = {'hands-lower': {'segment': 'S13', 'from_local': 150, 'done_local': 166},
              'nod': {'segment': 'S14', 'from_local': 101.2, 'peak_local': 104.6, 'settled_local': 117}}

EVENTS = [
    # ---------------------------------------------------------------- B01 (S01, then S02a at 0.50 s)
    ('latch', ('B01', 0.0),
     "frame 0 (S01, the hook: Part 2's last shot continued): Brody's wristband hand on the knob of Milo's door under "
     "the brass peephole; the latch gives (S01.png)",
     "a dry latch click at full level on frame 0 (the loop's hand-over from 'his door.'), then the door's slow creak"),
    ('door-swing', ('B01', 0.05),
     "the door swings in, away from his hand, onto black (miloDoorSwing 0.05-0.50, EASE.out); his hand stays up where "
     "the knob was; S01-end is the frame at the cut",
     "(the slow creak, under it)"),
    ('cut-doorway', ('@', 'S02a', 0),
     "the cut to S02, low past Brody's right shoulder up into the dark doorway: the stooped, door-wide shape, its LEFT "
     "hand's three long fingers lying back across the latch-side casing (curl 0, S02.png); nothing else moves",
     '(the creak carries over the cut)'),
    ('curl-start', ('B01', 0.60),
     "THE CURL: the three fingers wrap slowly round the casing edge, f18-f27 (guestAtMiloDoor: smoothstep; the dark's "
     "only motion; arms, torso, head and feet never move)",
     'a soft creak of plaster as the fingers curl (f18-f27)'),
    ('curl-done', ('B01', 0.90),
     "curled round the casing (curl 1; S02-end at B01 0.95), held until B04's first frame (f229)",
     '(none)'),
    ('milo-call', ('B01', 'Milo?'),
     "nothing moves: Brody (his right shoulder a foreground edge at frame left) calls into the dark; no lip-sync",
     "(voice) BRODY dry and close at frame left; no sub-bass under it"),
    # ---------------------------------------------------------------- B02 (S03a, then S04 on 'It's')
    ('cut-milo', ('@', 'S03a', 0),
     "hard cut to Milo exactly where Part 2 left him: on the hall floor by the open closet, both hands clamped over his "
     "mouth, eyes wide (S03.png); dead still but a held breath",
     '(faint room tone)'),
    ('labels-in', ('B02', 0.0),
     "(edit only) the top label 'DON'T OPEN THE DOOR - PART 3' and the corner tally 'RULES BROKEN: 2' fade in on the "
     "cut to S03 and stay to the scare peak (off on its hard cut, approved by the creator at the rough cut); the "
     "corner clock '5:59 AM' (on since frame 0)",
     '(none)'),
    ('cut-its', ('@', 'S04', 0),
     "the cut on 'It's' (1 frame before the onset), fix 2: the dark side-on two-shot, the stooped shape towering over a "
     "small Brody at left in the doorway's mouth (its head, peephole and curled casing grip readable); it doesn't move",
     '(voice)'),
    # ---------------------------------------------------------------- B03 (S02b)
    ('look-up', ('B03', 'Bro.'),
     "S02 again (S02-end's framing, curled fingers held): Brody tips his head back, looking up and up at it, on 'Bro.'",
     "(voice) BRODY under the doorway, frame left; his slides shuffle"),
    ('hug', ('B03', 'tall.'),
     "on 'tall' his arms swing open for a hug (hugAt 1.35-1.75, EASE.inOut; S02-b03 at 1.55 mid-swing; at the end his "
     "right arm, wristband and all, fills the lens's left edge); the shape doesn't move",
     "(voice); his slides shuffle as he opens up; no comic sound (the shape is in frame)"),
    # ---------------------------------------------------------------- B04 (S05a)
    ('creep-start', ('B04', 0.0),
     "S05, close on the three long gray fingers across the casing (S05.png): THE CREEP starts. The hand peels off the "
     "casing and creeps toward Brody along ONE smooth path (guestAtMiloDoor: k 0 -> 0.15 by the cut; S05-end at B04 "
     "2.7 = k 0.148); slow, never a lunge or a grab; only its left arm moves, and in this lens only the hand is seen "
     "(fix phase: the fingers slide back behind the casing, the arm travels out of frame, the hand slides down into "
     "view from the top into S05-end)",
     "a dry plastic creak per finger joint, slow (the peel, f229-f254, turns the joints most)"),
    ('door-hold', ('B04', 'door.', 'end', 0.0),
     "the 0.9 s hold after 'door': only the hand creeps on, slower, easing down into S05-end (k ~0.13 -> 0.15)",
     '(none)'),
    # ---------------------------------------------------------------- B05 (S03b, then S06a on 'The')
    ('hands-down', ('B05', 0.3),
     "S03 again: Milo's hands come off his mouth (handsDown 0.3-1.1; S03-b05 at 0.7 about halfway), his eyes and head "
     "go to the living-room window (off frame left): the idea",
     '(none)'),
    ('six-pulse', ('B05', 'six.'),
     "(edit only) the corner clock '5:59 AM' pulses once on 'six'",
     '(none)'),
    ('cut-the', ('@', 'S06a', 0),
     "the cut on 'The' (1 frame before the onset): the living-room window in the pitch dark, the white blind shut "
     "tight (S06.png); nobody at it yet, nothing moves",
     '(voice)'),
    # ---------------------------------------------------------------- B06 (S07, S05b, S06b, S06c): wordless action
    ('sprint', ('B06', 0.0),
     "S07: Milo scrambles up and bursts out of the hall mouth, sprinting at the lens (sprint 0-1.6; S07 at 0.3), the "
     "lens swinging round to his side as he passes (S07-end at 0.8); its creeping fingers at frame left (k ~0.2), well "
     "clear of his head; full-body, anticipation, overshoot, motion blur",
     "fast footsteps from the first frame (the animator lists the foot-contact frames)"),
    ('creep-closer', ('@', 'S05b', 0),
     "S05 again, fix 2: its fingers and Brody's grin in ONE frame; the fingers creep an inch closer (k 0.235 -> 0.30 "
     "over the shot, guestAtMiloDoor); his grin readable at phone size, arms still open",
     'a finger-joint creak'),
    ('cord-yank', ('B06', 3.25),
     "S06b: Milo at the window, his left hand on the pull, yanks the cord (cordYank 3.25-3.70)",
     "the cord's ratchet"),
    ('cord-jam', ('B06', 3.55),
     "the cord jams: one side drops and the blind hangs crooked from the headrail, still shut (S06-jam at 3.6)",
     "the ratchet jamming (a hard plastic clack)"),
    ('grab', ('@', 'S06c', 0),
     "the script's second S06 segment (the same lens): both hands on the bottom rail, he leans back a step",
     '(none)'),
    ('rip', ('B06', 4.95),
     "THE RIP: the whole blind tears off its brackets, headrail and all (ripK 4.95-5.60; S06-rip at 5.3: a diagonal "
     "slab in mid-air from the window top down to his chest)",
     'a big plastic RRRIP'),
    ('rrrip-caption', ('B06', 4.95),
     "(edit only) the red sound caption 'RRRIP.' on the rip",
     '(none)'),
    ('blind-down', ('B06', 5.60),
     "the blind hits the floor in a heap at his feet; the bare window, still dark",
     'the clatter as the blind comes down'),
    # ---------------------------------------------------------------- B07 (S06c carries on, then S08a at 0.40 s)
    ('dawn', ('B07', 0.0),
     "ONE cut from dark to day inside the S06c take (no flicker): gray-gold dawn bursts in through the bare window over "
     "Milo, a silhouette, his right arm up over his eyes, the blind a heap at his feet (S06-b07 at 0.2). From this "
     "frame the monster is FROZEN: guestAtMiloDoor returns the S08 pose every frame (the creep ended at f600.5)",
     'a warm whoosh as the light lands'),
    ('clock-600', ('B07', 0.0),
     "(edit only) the corner clock flips '5:59 AM' -> '6:00 AM' on the light",
     '(none)'),
    ('reveal', ('@', 'S08a', 0),
     "hard cut to S08, THE REVEAL (fix 4): the monster whole in the dawn light, stooped in Milo's doorway, feet on the "
     "threshold, frozen mid-reach with its fingertips an inch from Brody's face (a gap at phone size), its head clear of "
     "the fridge outline against a contrasting background; nothing moves; 0.9 s silent hold before the line",
     "a deep sub hit on the cut (kept below the B17 peak), then morning room tone (a far street)"),
    # ---------------------------------------------------------------- B08 (S09a, then S09b on 'small')
    ('limbo', ('B08', 0.0),
     "S09 re-blocked (fix 1: the monster stays frame RIGHT, as in S08): Brody bends back from the knees and slides out "
     "under the frozen arm to frame LEFT (limbo 0.0-0.5, EASE.inOut; no limb brushing it; a clear gap of air), his grin "
     "readable at 3/4",
     '(none)'),
    ('squint', ('B08', 'Bro.'),
     "out the other side, he squints up at it (S09-end's beat) on 'Bro.'; it doesn't move",
     "(voice) BRODY a step out from under its arm, frame left"),
    ('punch-small', ('@', 'S09b', 0),
     "the snap punch-in on 'small' (a rendered tighter S09 lens, fix 4): a bare putty-gray forearm past the too-short "
     "navy cuff in the same frame as the strained tiny brass buttons; nothing moves",
     '(voice)'),
    ('bwomp', ('B08', 'small.', 'end', 0.03),
     "(nothing new: the punch holds)",
     "a small comic 'bwomp' just after 'small'"),
    # ---------------------------------------------------------------- B09 (S10a)
    ('rule3-strip', ('B09', 0.0),
     "(edit only) the rule 3 strip '3. NEVER LOOK THROUGH THE PEEPHOLE. IT LOOKS BACK.' slides in above its head, held "
     "to B10's end. Under it S10a: the XCU of its head in daylight, a very slow push-in on the peephole (S10 at 1.0, "
     "S10-end at 2.5); nothing on it moves",
     'a paper rustle as the strip lands'),
    # ---------------------------------------------------------------- B10-B11 (S11, one take, to the cut on 'Pitch')
    ('chair-scrape', ('B10', 0.0),
     "S11: Brody under its head drags the kitchen chair the last bit into place beside the doorway (done by ~0.4 s), "
     "then stands by it grinning up",
     'a chair scrape'),
    ('finger-up', ('B10', 'peephole.'),
     "one finger up on 'peephole' (the rules-lawyer: S11.png at B10 0.64)",
     '(voice) BRODY beside it, frame left'),
    ('name-tag', ('B10', 'peephole.'),
     "(edit only) the name tag with an arrow 'BRODY - SURVIVAL SKILLS: STILL 0' pops left of his head (over its dark "
     "sleeve); the rule 3 strip stays up",
     '(none)'),
    ('step-up', ('B10', 'face.'),
     "on 'face' he is up on the chair and leaning his eye in (chairStep 1.60-2.05: the push-off leads the word by 5 "
     "frames, the weight goes up on it); the camera cranes up with him",
     'a small squeak as he steps up'),
    ('eye-at-lens', ('B10', 2.05),
     "his eye a finger's width off the brass (never touching: >= 0.15 everywhere), hands on the door frame; held "
     "through the cut (S11-end at B11 0.4)",
     '(none)'),
    ('rule3-off', ('B11', 0.0),
     "(edit only) the rule 3 strip goes off at B10's end",
     '(none)'),
    # ---------------------------------------------------------------- B11 (S12)
    ('pitch-cut', ('@', 'S12', 0),
     "the cut on 'Pitch' (1 frame before the onset): the POV into its peephole (S12, 2D): the round brass ring, pitch "
     "black inside (S12.png)",
     '(voice) room tone only under the lines'),
    ('blink-pov', ('B11', 'blinks.'),
     f"the black blinks: something closes across the glass and opens again, 6 frames from the word's onset frame, the "
     f"lid per frame {BLINK_LID} (open fraction: the 2D lid covers 1 - k of the glass; S12-blink = the first frame); a "
     f"faint brass rim catches the light (blinkAt)",
     'a dry brass tick on the blink'),
    # ---------------------------------------------------------------- B12-B13 (S13, one take, to the cut on 'It')
    ('fall', ('@', 'S13', 0),
     "S13 low from the floor: Brody falls into frame backwards off the chair (fall 0-0.5, EASE.in; the chair tips at "
     "0.25 and is kicked away; S13 at 0.3 in the air); high above, its peephole head, frozen, faces down at him",
     'a chair clatter on the cut'),
    ('land', ('B12', 0.50),
     'he lands flat on his back',
     'a body thud'),
    ('stamp', ('B12', 'back.'),
     "(edit only) the 'RULE 3: BROKEN' stamp slams in at centre (C4 stamp shake: 6 frames, 8 px, 2%) and shrinks into "
     "the corner tally, which ticks to 'RULES BROKEN: 3'. Under it: head and shoulders lifted, staring up at it "
     "(S13-back at 0.54)",
     "the stamp's dry thud"),
    ('hands-mouth', ('B13', 0.60),
     "rolled onto his side, both hands clamp over his mouth (hands 0.0-0.6, EASE.inOut), then held through 'Silence "
     "won't hide him.': a held breath only (S13-end at 1.2)",
     '(none)'),
    ('hands-lower', ('B13', 'Then'),
     "v3.1 (Brody's tell, no lip-sync): his hands stay clamped over his mouth through the gap after 'him.'; on 'Then' "
     "he lowers both hands from his mouth to his chest, where he lies (the script's '(lowering his hands from his "
     "mouth)': EASE.inOut from this frame, S13 local f150, done on 'leave', local f166), and on 'leave' his head lifts "
     "a little off the boards (a small head tip, the grin still to the lens), then he holds, breathing only, to the cut; "
     "its head high above, frozen",
     "(none: under his own line)"),
    ('leave', ('B13', 'Then'),
     "NEW (v3): 'Then I'll just leave.' (no lip-sync: the mouth decal never moves): his hands come down from his mouth "
     "over 'Then I'll just' and his head lifts on 'leave' (hands-lower, v3.1), staring up at it; nothing else moves "
     "(S13-leave: the head up, the hands down); held, breathing only, to the cut on 'It'",
     "(voice) BRODY on the floor under it (S13), pan -0.2, dry and close, read flat: no comic sound"),
    ('cut-it', ('@', 'S10b', 0),
     "the cut on 'It' (1 frame boundary before the onset, 0.42 s after 'leave.') to S10 again: its peephole in daylight "
     "(S10's framing)",
     '(voice)'),
    ('blink-lens', ('B13', 'anywhere.'),
     f"the brass lens blinks once: 6 frames from the word's onset frame, the 3D lid per frame {BLINK_LID} (setOpen; "
     f"S10-blink = the 4th frame, shut); it can blink while held",
     'a dry brass tick on the blink'),
    # ---------------------------------------------------------------- B14 (S10b carries on, S14 on 'Up', S05d on 'When')
    ('held-day', ('B14', 'All'),
     "NEW (v3): S10b carries on into B14: its head frozen in the daylight, the lens open, nothing on it moves (no blink) "
     "over 'All day, the light holds it.'; the cut on 'Up' ends it",
     '(voice) daylight room tone under S10'),
    ('cut-up', ('@', 'S14', 0),
     "the cut on 'Up' (the frame boundary 24 ms before the onset) to S14 from beside the TV, locked off: the light "
     "ladder runs (timelapseK from this frame to 'sunset', linear), daylight sweeps across the room; the two phones on "
     "the table stay black; Brody's bedroom door open at the back (never pointed at); the monster out of frame",
     'a fast-forward whirr starts on the cut'),
    ('clock-spin', ('@', 'S14', 0),
     "(edit only) the corner clock spins '6:02 AM' -> '5:57 PM' from the cut on 'Up', landing on 'sunset'",
     '(none: under the whirr)'),
    ('drop', ('B14', 'Up'),
     "both boys drop onto the couch on 'Up all night' (the drop starts on the cut: v2's drop, 0.58 s, from S14's first "
     "frame; v2's walk-in frames before it are gone)",
     '(voice, under the whirr)'),
    ('asleep', ('B14', 'sleep'),
     "out cold by 'sleep' at the latest, heads together (eyes-closed decals; Brody keeps the locked grin; S14 at 'Up' "
     "+21 frames already asleep, S14-mid at 'Up' +42 frames)",
     '(voice)'),
    ('jolt', ('B14', 'sunset.'),
     "on 'sunset' the light goes dim orange and both jolt upright (jolt from this frame, 0.27 s, EASE.out; S14-end at "
     "+7 frames); the time-lapse ends here: real time from now on, the orange light holding (it may sink a hair)",
     'the whirr stops dead'),
    ('stare', ('B14', 'Bro.'),
     "NEW (v3): both boys upright on the couch, staring at the window (their heads turned to it after the jolt); Brody "
     "says it flat (no lip-sync; his tell is the nod, v3.1); nothing else moves",
     "(voice) BRODY on the couch beside Milo, pan -0.2, dry and close, read flat: no comic sound"),
    ('nod', ('B14', 'Bro.'),
     "v3.1 (Brody's tell, no lip-sync): Brody only, one small chin nod, his head dipping toward the window on 'Bro.': "
     "from rest after S14 local f101.2, the dip's peak at local f104.6 (3 frames after the onset; S14-sundown at local "
     "f105), back up and settled by local f117, before 'The sun's going down.'; Milo holds; a tiny second tilt on "
     "'going' (peak local f143.2, settled by f154)",
     '(none)'),
    ('sun-down', ('B14', 'The'),
     "NEW (v3): 'The sun's going down.': both still staring at the window (Brody's tiny tilt on 'going', v3.1); held "
     "0.42 s after 'down.' to the cut on 'When'",
     '(voice) BRODY, flat'),
    ('cut-when', ('@', 'S05d', 0),
     "NEW (v3, segment S05d): the cut on 'When' (1 ms before the onset) to S05 at sunset (the S05c lens): its frozen "
     "fingers by the casing in a WIDE orange strip of sun (one step earlier on the dusk ladder than S05c: the strip "
     "wider and higher on the fingers); sunlit gray fingers with separate joints, the strip a band of warm light across "
     "them and the casing (fix 3's look, no emissive glow); nothing moves but the light, very slowly (the strip "
     "narrows a hair over the shot); the fingers never move",
     '(voice) a thin evening room tone under S05 (no sting)'),
    ('moves', ('B14', 'moves.'),
     "NEW (v3): 'it moves.' lands on stillness: the fingers do NOT move (lit); the 0.5 s hold after the word to B15's "
     "first frame (new still S05-b14)",
     '(voice)'),
    # ---------------------------------------------------------------- B15 (S15, S16a, S17, S18, S16b, S05c, BLACK)
    ('clock-558', ('B15', 0.0),
     "(edit only) the corner clock reads '5:58 PM' from the first frame",
     '(none)'),
    ('switch-slap', ('B15', 0.05),
     "S15: Milo's hand slaps flat onto the wall-switch plate beside his doorway (S15.png); behind him, an arm's length "
     "off, its frozen fingers in the narrowing orange strip of sun (strip 1.0 -> 0.6 over the shot, 0-1.9 s)",
     'the slap of his palm on the plate'),
    ('switch-click', ('B15', 0.60),
     "he flicks the toggle up: nothing, no power (S15-end at 1.45: his hand still on the toggle)",
     "a dead switch click (0.12 s before 'Still')"),
    ('no-power', ('B15', 'Still'),
     "NEW (v3): 'Still no power.' over his hand still up on the dead toggle; S15 holds 0.18 s after 'power.' to the cut",
     '(voice) NARRATOR'),
    ('flashlight-click', ('B15', 1.97),
     "S16a (the cut at 1.90 s, in the gap after 'power.'): the old flashlight in Milo's hands; his thumb clicks it on "
     "local frame 2: nothing",
     "a dead flashlight click (0.25 s after 'power.', 0.28 s before 'The')"),
    ('shake-empty', ('B15', 2.25),
     "he shakes it, the battery door open (shake 2.25-2.90, as v2; S16 at 2.6)",
     "the hollow rattle, kept LOW under 'The flashlight has' (the plan puts the line over the shake)"),
    ('empty-slot', ('B15', 'batteries.'),
     "NEW (v3): on 'batteries' he tips the open battery door to the lens: the slot EMPTY, held to the cut (0.16 s after "
     "the word)",
     '(voice) NARRATOR'),
    ('remote-crack', ('B15', 4.15),
     "S17 (the cut at 4.05 s): Milo cracks the TV remote open on the coffee table (local frame 3)",
     "the remote's back snapping off"),
    ('batteries-pop', ('B15', 4.27),
     'both batteries pop out (S17 one frame before)',
     'batteries pinging on the table'),
    ('battery-roll', ('B15', 4.35),
     "one battery rolls off for the couch (roll 4.35-5.25, EASE.out; S17-end at +15 frames), gone under it",
     'the battery rolling'),
    ('dive', ('B15', 5.70),
     "S18 (the cut at 5.65 s), from high behind him: Brody dives under the couch after it, flat out, arms first: the "
     "take-off on local frame 1, his body on the floor by ~5.85 s (before 'I'), then the slide in under the couch, arm "
     "in to the shoulder (dive 5.70-6.55; S18 at 6.1667)",
     "Brody's slide-sandal slap on the take-off; the dive thump on the floor contact (by 5.88 s: off 'I got it!')"),
    ('got-it', ('B15', 'I'),
     "NEW (v3): 'I got it!' as he slides in and grabs the battery under the couch (no lip-sync)",
     "(voice) BRODY diving under the couch, pan -0.2, dry and close, read flat: no comic sound"),
    ('pop-up', ('B15', 6.65),
     'he pops up beside his own open bedroom door, the battery in his hand (the lens now from the coffee table)',
     '(none)'),
    ('toss', ('B15', 'Catch!'),
     "he tosses the battery to Milo, off frame: the wind-up from ~7.05 s, the release on 'Catch!', the follow-through to "
     "the cut (toss 7.05-7.60; S18-end at 7.3667)",
     "(voice) BRODY up beside his door, flat (no whoosh)"),
    ('catch', ('B15', 7.75),
     "S16 again (the cut at 7.70 s, 0.13 s after 'Catch!'): Milo catches it (local frame 2)",
     'the catch (the battery smacks into his palm)'),
    ('battery-jam', ('B15', 8.00),
     "he jams it into the slot (jam 8.00-8.50)",
     '(none)'),
    ('battery-home', ('B15', 8.50),
     "the battery door snaps shut: loaded (S16-end 2 frames before)",
     'the battery clicking home'),
    ('strip-slide', ('B15', 8.95),
     "S05 at sunset (S05c, the cut at 8.90 s), fix 3: the last orange strip of sun slides off its fingertips (slide "
     "8.95-9.95, linear; S05-b15 at +8 frames); sunlit gray fingers with separate joints, the strip a band of warm light "
     "across them and the casing (no emissive glow); the fingers never move (frozen pose)",
     '(none)'),
    ('too-late', ('B15', 'Too'),
     "NEW (v3): 'Too late.' while the strip slides off its fingertips",
     '(voice) NARRATOR'),
    ('strip-off', ('B15', 9.95),
     "the strip has left the fingertips (they are in the dusk shadow on S05c's last 3 frames)",
     '(none)'),
    ('black', ('@', 'BLACK', 0),
     "(edit only) ONE cut to true black for 1.0 s (30 frames, no flicker). It changes doors here, unseen. The red "
     "sound caption 'CREEEAK.' on the right side",
     "one long door creak from the right of frame (Brody's side) and a small crack of wood"),
    # ---------------------------------------------------------------- B16 (S08b)
    ('click-beam', ('@', 'S08b', 0),
     "CLICK on frame 1: the beam snaps on and lands on Milo's bedroom doorway, seen from the room (S08's reveal "
     "framing): EMPTY, the open door and the dark room beyond (S08-b16). The monster is in Brody's doorway now "
     "(guestAtBrodyDoor), off this lens",
     'the flashlight click on frame 1'),
    ('clock-559', ('B16', 0.0),
     "(edit only) the corner clock flips '5:58 PM' -> '5:59 PM' on the click",
     '(none)'),
    ('drift', ('B16', 'doors.', 'end', 0.0),
     "after 'doors' the beam drifts right, off the empty doorway (EASE.inOut to the cut; S08-b16-end is the frame at "
     "the cut), in total silence",
     "every sound cuts dead at the end of 'doors' (a 5-10 ms fade-out): 1.15 s of total digital silence to the peak"),
    # ---------------------------------------------------------------- B17 (S19a, then S19b in the gap before 'Light')
    ('scare-peak', ('@', 'S19a', 0),
     "frame 1 of B17, the hard cut on the scare peak (S19.png): Brody front-on in the beam, back to the pale wall, "
     "hands over his mouth; behind him, stooped out of his own doorway, the monster whole in the beam and frozen "
     "(guestAtBrodyDoor), its fingers an inch over the back of his head; his shadow's top edge a gap under them on the "
     "wall (~51 px at 1080 wide, the fix-phase restage); nothing moves (it is lit); a 0.52 s hold before the line "
     "(v3.1; v3: 0.99 s); 'This time, he didn't say a word. It found him anyway.' over the wide (the first line "
     "re-voiced in v3.1, after the peak shake). (edit) the scare-peak frame shake (C4: 12 frames, "
     "24 px, 6% bump)",
     "the scare peak on this frame: a hard brass CLACK with sub-bass, the loudest sound in the episode; then silence "
     "under the lines"),
    ('close-cut', ('@', 'S19b', 0),
     "fix 6, v3: the cut in the gap before 'Light' (v2: before 'If') to S19's second appearance, a tighter 3D lens (not "
     "a crop) on its fingers and the top edge of Brody's shadow on the wall, the gap between them readable; the same "
     "frozen pose and light as S19 wide; nothing moves; held to B17's end (5.13 s, three lines)",
     "(none: silence, then 'Light holds it.')"),
    ('light-holds', ('B17', 'Light'),
     "NEW (v3): 'Light holds it.' over its lit fingers (nothing moves: it is lit; S19-close re-rendered on this frame)",
     '(voice)'),
    ('shadows-dont', ('B17', 'Shadows'),
     "NEW (v3): 'Shadows don't.' over the edge of Brody's shadow a hair under them; nothing moves",
     '(voice)'),
    ('if-turns', ('B17', 'If'),
     "'If he turns, his shadow hits its hand.' (the locked line) over the same close; nothing moves",
     '(voice)'),
    # ---------------------------------------------------------------- B18 (S20, then S19c on 'Don't')
    ('out-loud', ('B18', 'Brody.'),
     "(edit only) the small white italic '(OUT LOUD)' tag above Milo's caption. Under it S20: Milo behind the "
     "flashlight, the beam toward the lens (a soft flare), locked off: nothing moves (no lip-sync)",
     "(voice) MILO out loud, the narrator's exact render, placed behind the flashlight off frame left (pan -0.3), "
     "dry, over silence"),
    ('cut-dont', ('B18', "Don't"),
     "the cut on 'Don't' (the frame boundary 13 ms before the onset) to S19 wide (S19c): Brody front-on in the beam, "
     "back to the pale wall, hands over his mouth, STILL through 'Don't turn around.' and his own 'Why?' (breath only); "
     "behind him it, frozen; his shadow's top edge ~51 px under its fingertips (1080 wide)",
     '(voice) MILO, off frame left'),
    ('tag-off', ('B18', 'Why?'),
     "(edit only) the '(OUT LOUD)' tag goes off for Brody's lines (his captions green, no tag)",
     '(none)'),
    ('why', ('B18', 'Why?'),
     "NEW (v3): 'Why?': he doesn't move (no lip-sync)",
     "(voice) BRODY front-on in the beam, his back to his own doorway, pan -0.2, dry, read flat, over silence"),
    ('turn-start', ('B18', 'behind'),
     "on 'behind' (v3; v2: on 'Don't') Brody's head AND shoulders begin the quarter turn toward his door (fix 5: the "
     "waist twist to headTurn 0.42, feet planted, EASE.inOut, 20 frames); his shadow's edge visibly creeps toward its "
     "fingers: the gap ~51 px -> ~35 px (S19-b18, the last frame of 'behind') -> >= 20 px at the freeze (1080 wide), "
     "never under 20 px, never on them",
     '(voice) BRODY'),
    ('turned', ('@', 'S19c', 96),
     "the turn is done: Brody holds DEAD STILL f96-f99, so the clip's last frame (the freeze frame, S19-end) is sharp, "
     "with no motion blur",
     "(none: 'me?' ended at local f91)"),
    # ---------------------------------------------------------------- B19 (the freeze)
    ('freeze', ('@', 'FREEZE', 0),
     "(edit only) FREEZE on the S19c clip's last frame for the rest of the video (0.29 s after 'me?'): a red flash, then "
     "the held frame; a red marker circle around its fingers taking in the edge of Brody's shadow (placed on the "
     "rendered frame in step 5); the end card '1K LIKES = PART 4' pops and stays; the spoken captions, top label and "
     "tally go off (C5; the clock '5:59 PM' stays); the end-card zone y 715-1275 keeps clear of the key action",
     "the 0.5 s freeze stinger (a dry hit with a short tail) on this frame, then the CTA over silence"),
    ('cta', ('B19', 'Hit'),
     "(edit only) the CTA captions under the card (HIT 1K LIKES / FOR PART 4. / BEFORE BRODY TURNS / TO HIS DOOR.)",
     '(voice) the CTA'),
    ('loop', ('B19', 'door.', 'end', 0.0),
     f"(edit only) the freeze holds to the last frame (f{EPISODE_FRAMES - 1})",
     "'his door.' ends; on the loop it hands over to B01's latch click on frame 0"),
]

# Where the step-3 state (lib/ep03-set.js), a still or a doc timed the moment differently (text only: the event time
# above is the one to follow).
PLAN_NOTES = {
    'cut-the': "frames.json beat_sheet and ep03-set.js B05 'cut' said 1.84 s (12.220 s rounds to frame 367, 14 ms INSIDE "
               "'The' 12.219-12.383): now 1.82 (frame 366, 12.200 s, 19 ms before the onset); frames.json updated",
    'pitch-cut': "frames.json and ep03-set.js B11 'cut' said 0.52 s (frame 976, 3 ms inside 'Pitch' 32.530): now 0.49 "
                 "(frame 975, 32.500 s); frames.json updated",
    'cut-it': "v2: frames.json and ep03-set.js B13 'cut' said 1.79 s (9 ms inside 'It'), set to 1.7633. v3: 'It' is at "
              "42.068 s (timing.json's cut stamp is that onset): the cut is frame 1262 (42.0667 s, 1 ms before it), "
              "B13 3.2967 in frames.json; ep03-set.js still holds the v2 value (nothing reads it for timing)",
    'turn-start': "v2 started the turn on 'Don't' (S19c f0-f37, 5 still frames). v3 (beats.json B18): Brody stays still "
                  "through 'Don't turn around.' and 'Why?' and the turn starts on 'behind' (f2429, S19c local 76); the "
                  "freeze is fixed by the CTA at f2453, so the turn has 20 frames (0.67 s, v2: 37) + 4 still frames for "
                  "a sharp freeze. ep03-set.js turn [1.25, 2.58] is v2's",
    'cut-up': "beats.json B14: 'cut on Up to S14'. v2 S14 opened 0.6 s before 'Up' (the boys walking in); v3 opens on "
              "'Up' (S10b holds 'All day, the light holds it.' before it), so the drop starts on the cut",
    'cut-when': "beats.json B14: 'cut on When to S05 at sunset'; the task's shot plan says 'cut in the gap after it' "
                "(Brody's line): the cut on 'When' (f1545, 51.500 s) is also 0.42 s after 'down.' ends (51.084), "
                "inside that gap: both hold",
    'flashlight-click': "beats.json B15 plan: 'click, nothing (1.90)', i.e. on S16a's first frame; here 2 frames in "
                        "(1.9667 s) so the flashlight reads before the click (v2 had 0.4 s of it)",
    'shake-empty': "beats.json B15 sfx keeps every effect off the words, but its plan puts 'The flashlight has no "
                   "batteries.' (2.24-3.91) over the shake (2.25-2.90): the rattle plays low under the line",
    'creep-start': "ep03-set.js B04 creepRamp 0 -> 0.15 (EASE.inOut over the beat, no peel): the creep now comes from "
                   "ep03-guest-pose.js (CREEP_KNOTS: the peel first, k 0.15 at f311)",
    'creep-closer': "ep03-set.js B06 creepRamp 0.2 -> 1.0 over the beat gives k 0.515 at S05-b06's t 3.0; the one smooth "
                    "path gives k 0.235 -> 0.30 in S05b (fix 2 re-frames this shot anyway)",
    'cord-jam': "ep03-set.js: the blind state turns 'jammed' at cordYank[0] + 0.3 = 3.55 s (not at the yank's end)",
    'step-up': "ep03-set.js chairStep 1.60-2.05 leads 'face' (1.770) by 0.17 s: kept as the anticipation, the weight "
               "lands on the word (beats.json: 'On face he steps up')",
    'land': "beats.json B12 sfx: 'a chair clatter and a body thud on the cut'. The stills (S13 in the air at 0.30, "
            "S13-back down at 0.54) and the state (fall 0-0.5) land him at 0.50: the clatter on the cut, the thud on "
            "the landing",
    'switch-slap': "S15.png (t 0.05) is the palm flat on the plate; ep03-set.js switchAt 0.6 is the toggle: two events, "
                   "the slap then the dead click",
    'drift': "ep03-set.js drift [2.3, 3.82] starts inside 'doors.' (2.240-2.667): beats.json says 'On doors every sound "
             "cuts dead, then 1.15 s of total silence while the beam drifts', so the drift starts at the word's end",
    'dive': "v2: dive 4.90-6.20, pop-up 6.20, toss 6.55-7.15 (S18.png 5.6, S18-end 6.9). v3 (beats.json B15 plan): dive "
            "5.65-6.55 on 'I got it!', pop-up ~6.65, toss 7.05-7.60 on 'Catch!' in a 2.05 s shot (v2: 2.2 s): the dive "
            "is quicker. Its floor contact is set by ~5.85 s so the thump stays off 'I' (5.916); stills moved to "
            "S18.png 6.1667 and S18-end 7.3667 (the same fractions of the dive and the toss)",
    'catch': "beats.json B15 plan: catch about 7.75, jam about 8.00-8.50 (v2: 7.20 / 7.55-7.95 / home 7.95)",
    'strip-slide': "beats.json B15 plan: 'the last strip of orange sun slides off its fingertips (about 8.95-9.95)'; "
                   "v2 8.25-9.15; 'Too late.' (9.17-9.83) lies over the slide",
    'close-cut': "v2's fix 6 cut was an extra cut not in beats.json (the gap before 'If'); v3's beats.json lists it ('at': "
                 "'Light', from the gap before 'Light'): the cut sits at the gap's midpoint (frame 2164, 72.133 s), not "
                 "on 'Light' (timing.json stamps 72.329, the word onset)",
    'milo-call': "beats.json B01 action: \"'Milo?' at 0.95 s\"; measured onset 0.967",
    'grab': "beats.json B06 shots (consecutive) list S06 once; the script's cuts (src/data.py, timing.json) make the "
            "rip a second S06 segment at 4.80 s; the S06 module has one lens for all its frames, so at the same lens "
            "this cut is a continuity cut: S06c's first frame continues S06b's last unless the animator gives the rip "
            "its own angle (allowed: 'four shots, each one cause and one result')",
}


def fr(t):
    """The frame index of a time on the timeline (round half up, guarded against float noise)."""
    return int(math.floor(t * FPS + 0.5 + 1e-7))


def main(out=None):
    out = Path(out) if out else EP / 'edit' / 'timeline.json'
    timing = json.loads((EP / 'audio' / 'timing.json').read_text())
    bj = json.loads((EP / 'beats.json').read_text())
    lines = json.loads((EP / 'audio' / 'word_times.json').read_text())['lines']
    man = json.loads((EP / 'storyboard' / 'frames.json').read_text())
    assert timing['story_version'] == bj['story_version'] == STORY_VERSION, (timing['story_version'], bj['story_version'])
    beats = bj['beats']
    B = {b['id']: b for b in beats}
    # the measured beat times (timing.json) are the source; beats.json must agree
    for b in beats:
        tb = timing['beats'][b['id']]
        assert abs(tb['start'] - b['start']) < 1e-6 and abs(tb['end'] - b['end']) < 1e-6, f"{b['id']}: beats.json != timing.json"
    runtime = timing['runtime']
    assert abs(runtime - beats[-1]['end']) < 1e-6
    total = int(math.ceil(runtime * FPS - 1e-7))
    assert total == EPISODE_FRAMES, total

    def beat_frames(bid):  # the episode frames a beat covers (the last beat runs to the last frame)
        b = B[bid]
        return fr(b['start']), (total if bid == beats[-1]['id'] else fr(b['end']))

    def beat_of(f):
        return next(x for x in beats if beat_frames(x['id'])[0] <= f < beat_frames(x['id'])[1])

    words = [dict(w, beat=ln['beat'], sentence=ln['sentence'], speaker=ln['speaker']) for ln in lines for w in ln['words']]
    words.sort(key=lambda w: w['start'])

    def word(beat, w, n=1):
        hits = [x for x in words if x['beat'] == beat and x['w'] == w] or \
               [x for x in words if x['beat'] == beat and x['w'].rstrip('.,!?;:') == w]  # 'small' = 'small.'
        if len(hits) < n:
            raise KeyError(f"{beat}: no word {w!r} (#{n}) in {[x['w'] for x in words if x['beat'] == beat]}")
        return hits[n - 1]

    def line_of(beat, sentence):
        return next(ln for ln in lines if ln['beat'] == beat and ln['sentence'] == sentence)

    # ---------------------------------------------------------------- spans from the storyboard's beat_sheet
    setup_of = {f['file']: f['setup'] for f in man['frames']}
    rows = man['beat_sheet']
    assert [r['beat'] for r in rows] == [b['id'] for b in beats], 'beat_sheet must list every beat in order'
    spans = []  # (setup, beat, beat-local from, kind, file, variant, entry)
    for r in rows:
        b = B[r['beat']]
        on, sheet_cuts = [], []
        for i, f in enumerate(r['frames']):
            su = setup_of[f['file']]
            kind = 'freeze' if b.get('freeze') else 'clip'
            spans.append((su, r['beat'], float(f['from']), kind, f['file'], f.get('variant'), f))
            on.append(su)
            if i:
                sheet_cuts.append((float(f['from']), su, f.get('variant')))
            if 'black_to' in f:
                assert abs(f['black_to'] - (b['end'] - b['start'])) < 1e-6, 'the black runs to the beat end'
                spans.append(('BLACK', r['beat'], float(f['to']), 'black', None, None, None))
                sheet_cuts.append((float(f['to']), 'BLACK', None))
        dedup = [s for i, s in enumerate(on) if i == 0 or on[i - 1] != s]
        assert dedup == [s for s in b['shots']], f"{r['beat']}: beat_sheet shows {dedup}, beats.json lists {b['shots']}"
        # the planned in-beat cuts (beats.json segments): the wordless/action times are beats.json's own, the word cuts
        # carry a CUT_RULE on that word ('before' it, or a 'gap' that ends on it: v3's B17 close, 'from the gap before
        # Light')
        plan = [(s['at'], s['setup']) for s in b['segments'][1:]]
        assert len(plan) == len(sheet_cuts), (r['beat'], plan, sheet_cuts)
        for (at, su), (frm, su2, var) in zip(plan, sheet_cuts):
            assert su == su2, (r['beat'], su, su2)
            if isinstance(at, str):
                f_ = next(f for f in r['frames'] if float(f['from']) == frm)
                rule = CUT_RULES.get((r['beat'], f_['file'], f_.get('variant')))
                assert rule and ((rule[0] == 'before' and rule[1].rstrip('.') == at.rstrip('.')) or
                                 (rule[0] == 'gap' and rule[2].rstrip('.') == at.rstrip('.'))), (r['beat'], at, rule)
            else:
                assert abs(at - frm) < 1e-6, f"{r['beat']}: the {su} cut at {frm}, beats.json says {at}"

    # each span's start -> a cut time (episode s) and frame; CUT_RULES put in-beat cuts on words / in gaps
    cuts_moved = []
    starts = []
    for su, beat, frm, kind, file, variant, entry in spans:
        t_plan = B[beat]['start'] + frm
        rule = CUT_RULES.get((beat, file, variant)) if file else None
        if rule and rule[0] == 'before':
            w = word(beat, rule[1])
            f0 = int(math.floor(w['start'] * FPS + 1e-7))
        elif rule and rule[0] == 'gap':
            w1, w2 = word(beat, rule[1]), word(beat, rule[2])
            f0 = fr((w1['end'] + w2['start']) / 2)
            assert w1['end'] < f0 / FPS < w2['start'], f'{beat} {file}: the gap cut is outside the gap'
        else:
            f0 = fr(t_plan)
        if rule:
            # the storyboard's beat_sheet span must already say the same (the docs agree with this file)
            assert abs((f0 / FPS - B[beat]['start']) - frm) <= 0.5 / FPS + 1e-6, \
                f"{beat} {file}: frames.json beat_sheet says from {frm}, the cut rule gives {f0 / FPS - B[beat]['start']:.4f}"
            cuts_moved.append((beat, su, rule, f0))
        starts.append((su, beat, kind, f0, file, variant, entry))
    # merge continuous appearances of one setup (a span that starts at its beat's start right after the same setup)
    apps = []
    for su, beat, kind, f0, file, variant, entry in starts:
        if apps and apps[-1]['setup'] == su and apps[-1]['kind'] == kind and f0 == fr(B[beat]['start']) and not variant:
            apps[-1]['beat_ids'].append(beat)
            apps[-1]['entries'].append((beat, entry))
            continue
        apps.append({'setup': su, 'kind': kind, 'frame0': f0, 'beat_ids': [beat], 'variant': variant, 'entries': [(beat, entry)]})
    for a, nxt in zip(apps, apps[1:] + [None]):
        a['frame1'] = nxt['frame0'] if nxt else total
    # ids: one segment per appearance, letters for a setup used more than once (SEG_LETTERS pins some)
    count, pinned = {}, {}
    for a in apps:
        if a['kind'] == 'clip':
            count[a['setup']] = count.get(a['setup'], 0) + 1
    for (su, bid), letter in SEG_LETTERS.items():
        pinned.setdefault(su, set()).add(letter)
    seen, segs = {}, []
    for a in apps:
        f0, f1 = a['frame0'], a['frame1']
        if a['kind'] == 'clip':
            key = (a['setup'], a['beat_ids'][0])
            if count[a['setup']] == 1:
                letter = None
            elif key in SEG_LETTERS:
                letter = SEG_LETTERS[key]
            else:
                k = seen.get(a['setup'], 0)
                seen[a['setup']] = k + 1
                letter = [c for c in 'abcdefgh' if c not in pinned.get(a['setup'], ())][k]
            sid = a['setup'] + (letter or '')
            seg = {'id': sid, 'kind': 'clip', 'shot': a['setup'], 'scene': f"scenes/ep03/{a['setup']}.js", 'seg': letter,
                   'clip': f'render/clips/{sid}.mp4'}
            if a['variant']:
                seg['variant'] = a['variant']
        elif a['kind'] == 'black':
            b0 = B[a['beat_ids'][0]]
            seg = {'id': 'BLACK', 'kind': 'black', 'frozen': True, 'rgb': [0, 0, 0],
                   'note': f"true black made in the edit ({b0['id']} {f0 / FPS - b0['start']:.2f}-{f1 / FPS - b0['start']:.2f} s: "
                           "one cut, no flicker; it changes doors here, unseen; the creak and 'CREEEAK.' over it); "
                           "nothing to render"}
        else:
            src = segs[-1]
            assert src['kind'] == 'clip' and src['shot'] == a['setup'], 'the freeze must hold the clip before it'
            seg = {'id': 'FREEZE', 'kind': 'freeze', 'frozen': True, 'shot': a['setup'],
                   'source': {'segment': src['id'], 'clip': src['clip'], 'local_frame': src['frames'] - 1,
                              'frame': src['frame1'] - 1},
                   'note': f"the last frame of the {src['id']} clip held to the last frame (f{total - 1}), made in the "
                           "edit (red flash, the circle round its fingers and Brody's shadow edge, the end card)"}
        seg.update({'start': round(f0 / FPS, 4), 'end': round(f1 / FPS, 4), 'frame0': f0, 'frame1': f1, 'frames': f1 - f0,
                    'dur': round((f1 - f0) / FPS, 4)})
        # beat-local time at this segment's local 0, for every beat it covers
        seg['beats'] = []
        for bid in [b['id'] for b in beats]:
            bf0, bf1 = beat_frames(bid)
            if bf0 < f1 and bf1 > f0:
                seg['beats'].append({'beat': bid, 'local_from': round((max(bf0, f0) - f0) / FPS, 4),
                                     'local_to': round((min(bf1, f1) - f0) / FPS, 4),
                                     'beat_t0': round(f0 / FPS - B[bid]['start'], 4)})
        if seg['id'] in SEG_FIXES:
            seg['fixes'] = SEG_FIXES[seg['id']]
        seg['stills'] = []
        seg['events'] = []
        seg['_entries'] = a['entries']
        segs.append(seg)

    # ---------------------------------------------------------------- frame-exact asserts
    assert segs[0]['frame0'] == 0 and segs[-1]['frame1'] == total == EPISODE_FRAMES, (segs[0]['frame0'], segs[-1]['frame1'])
    for a, b in zip(segs, segs[1:]):
        assert a['frame1'] == b['frame0'], f"gap/overlap between {a['id']} and {b['id']}"
    for s in segs:
        assert s['frames'] > 0 and s['frames'] == round(s['end'] * FPS) - round(s['start'] * FPS), s['id']
        assert round(s['dur'] * FPS) == s['frames'], s['id']   # animate.js renders round(dur*fps) frames
    assert sum(s['frames'] for s in segs) == total
    assert len({s['id'] for s in segs}) == len(segs)
    byid = {s['id']: s for s in segs}
    assert [s['id'] for s in segs if s['shot' if 'shot' in s else 'id'] == 'S19'] == ['S19a', 'S19b', 'S19c', 'FREEZE']
    assert byid['S19b'].get('variant') == 'close' and byid['FREEZE']['source']['segment'] == 'S19c'
    assert [s['id'] for s in segs if s.get('shot') == 'S05'] == ['S05a', 'S05b', 'S05d', 'S05c'], 'S05d is the new one'
    # B01-B12 are finished: the same segments on the same frames as v2
    assert [s['id'] for s in segs[:len(FINISHED)]] == list(FINISHED), [s['id'] for s in segs[:len(FINISHED)]]
    for sid, (a0, a1) in FINISHED.items():
        assert (byid[sid]['frame0'], byid[sid]['frame1']) == (a0, a1), f"{sid}: a finished segment moved"
    assert segs[len(FINISHED)]['frame0'] == FINISHED['S12'][1] == fr(B['B12']['start'])

    # ---------------------------------------------------------------- cuts: none inside a spoken word
    cuts = []
    for a, b in zip(segs, segs[1:]):
        f = b['frame0']
        t = f / FPS
        inside = [w for w in words if w['start'] < t < w['end']]
        assert not inside, f"cut {a['id']} -> {b['id']} at {t:.4f} lands inside {inside[0]['w']!r}"
        prev = max((w for w in words if w['end'] <= t), key=lambda w: w['end'], default=None)
        nxt = min((w for w in words if w['start'] >= t), key=lambda w: w['start'], default=None)
        beat = beat_of(f)
        moved = next((m for m in cuts_moved if m[3] == f), None)
        on_word = bool(moved and moved[2][0] == 'before')
        if on_word:
            assert nxt['w'].rstrip('.,!?;:') == moved[2][1].rstrip('.') and 0 <= nxt['start'] - t < 1 / FPS, (a['id'], b['id'])
        cuts.append({
            'frame': f, 't': round(t, 4), 'from': a['id'], 'to': b['id'],
            'kind': 'freeze' if b['kind'] == 'freeze' else ('beat' if f == fr(beat['start']) else 'in-beat'),
            'beat': beat['id'], 'beat_local': round(t - beat['start'], 4) + 0.0,
            'sits': f"on {nxt['w']!r} (onset {nxt['start']:.3f}, the frame boundary {round((nxt['start'] - t) * 1000)} ms before it)"
                    if on_word else 'in a word gap',
            'gap': {'after': prev and f"{prev['beat']} {prev['w']!r} ends {prev['end']:.3f}",
                    'before': nxt and f"{nxt['beat']} {nxt['w']!r} starts {nxt['start']:.3f}",
                    'clear_after_ms': prev and round((t - prev['end']) * 1000),
                    'clear_before_ms': nxt and round((nxt['start'] - t) * 1000)},
            **({'rule': f"{moved[2][0]} " + ' / '.join(repr(x) for x in moved[2][1:])} if moved else {}),
        })

    # ---------------------------------------------------------------- events
    events = []
    for eid, anchor, picture, sound in EVENTS:
        if anchor[0] == '@':
            t = (byid[anchor[1]]['frame0'] + anchor[2]) / FPS
            desc = f"{anchor[1]} frame {anchor[2]}"
        elif isinstance(anchor[1], (int, float)):  # a picture-timed moment: on its frame (the sound goes there too)
            t = fr(B[anchor[0]]['start'] + anchor[1]) / FPS
            desc = f"{anchor[0]} +{anchor[1]:.2f} s"
        else:
            w = word(anchor[0], anchor[1])
            if len(anchor) >= 3 and anchor[2] == 'end':
                off = anchor[3] if len(anchor) > 3 else 0.0
                t = w['end'] + off
                desc = f"{anchor[0]} {anchor[1]!r} end" + (f" {off:+.2f} s" if off else '')
            else:
                off = anchor[2] if len(anchor) > 2 else 0.0
                t = w['start'] + off
                desc = f"{anchor[0]} {anchor[1]!r}" + (f" {off:+.2f} s" if off else '')
        t = round(t, 4)
        f = fr(t)
        seg = next(s for s in segs if s['frame0'] <= f < s['frame1'])
        beat = beat_of(f)
        edit_only = picture.startswith('(edit only)')
        ev = {'id': eid, 't': t, 'frame': f, 'segment': seg['id'], 'local': round(t - seg['frame0'] / FPS, 4) + 0.0,
              'local_frame': f - seg['frame0'], 'beat': beat['id'], 'beat_local': round(t - beat['start'], 4) + 0.0,
              'anchor': desc, 'edit_only': edit_only, 'picture': picture, 'sound': sound}
        if eid in PLAN_NOTES:
            ev['plan'] = PLAN_NOTES[eid]
        assert 0 <= ev['local_frame'] < seg['frames'] and ev['local'] > -0.5 / FPS, eid
        ev['local'] = max(ev['local'], 0.0)
        if seg['kind'] != 'clip':
            assert edit_only, f'{eid}: only edit-only events can sit in {seg["id"]}'
        events.append(ev)
        seg['events'].append({k: ev[k] for k in ('id', 'local', 'local_frame', 't', 'frame', 'edit_only', 'picture', 'sound')
                              } | ({'plan': ev['plan']} if 'plan' in ev else {}))
    assert len({e['id'] for e in events}) == len(events)
    assert set(PLAN_NOTES) <= {e['id'] for e in events}, set(PLAN_NOTES) - {e['id'] for e in events}
    assert all(a['frame'] <= b['frame'] for a, b in zip(events, events[1:]) if a['segment'] == b['segment']), 'events in order'
    E = {e['id']: e for e in events}

    # ---------------------------------------------------------------- the monster (lib/ep03-guest-pose.js FRAMES)
    blinks = [E['blink-pov']['frame'], E['blink-lens']['frame']]
    MON = {'curl': [E['curl-start']['frame'], E['curl-done']['frame']], 'creep': [byid['S05a']['frame0'], E['dawn']['frame'] - 0.5],
           'frozen': E['dawn']['frame'], 'black': [byid['BLACK']['frame0'], byid['BLACK']['frame1']], 'brody': byid['BLACK']['frame1'],
           'blinks': blinks}

    def phase(f):  # = ep03-guest-pose.js guestPhase(f / 30) (the self-test checks every frame)
        if f >= MON['brody']:
            return 'brody'
        if f >= MON['black'][0]:
            return 'black'
        if f >= MON['frozen']:
            return 'frozen'
        if f > MON['creep'][0]:
            return 'creep'
        if MON['curl'][0] < f < MON['curl'][1]:
            return 'curl'
        return 'grip'
    for s in segs:
        runs = []
        for f in range(s['frame0'], s['frame1']):
            p = phase(f)
            if runs and runs[-1]['phase'] == p:
                runs[-1]['to_local_frame'] = f - s['frame0']
            else:
                runs.append({'phase': p, 'from_local_frame': f - s['frame0'], 'to_local_frame': f - s['frame0']})
        door = {'brody': 'brody', 'black': None}.get(runs[0]['phase'], 'milo')
        s['monster'] = {'door': door, 'phases': runs,
                        'call': (None if s['kind'] != 'clip' else
                                 f"poseGuest(guest, {s['frame0']} / 30 + t)  // ep03-guest-pose.js: "
                                 + ('guestAtBrodyDoor' if door == 'brody' else 'guestAtMiloDoor'))}
    assert all(x['phase'] in ('frozen',) for x in byid['S08a']['monster']['phases'])
    for sid in ('S09a', 'S09b', 'S10a', 'S11', 'S12', 'S13', 'S10b', 'S14', 'S05d', 'S15', 'S16a', 'S17', 'S18', 'S16b', 'S05c'):
        assert [x['phase'] for x in byid[sid]['monster']['phases']] == ['frozen'], sid
    for sid in ('S08b', 'S19a', 'S19b', 'S20', 'S19c'):
        assert [x['phase'] for x in byid[sid]['monster']['phases']] == ['brody'], sid
    # the lit monster is never seen moving: the only lid motion is the two blinks, each inside its own shot
    assert MON['blinks'][0] < FINISHED['S12'][1] <= byid['S13']['frame0'] and byid['S10b']['frame0'] <= MON['blinks'][1]

    # ---------------------------------------------------------------- the locked script's timings
    bl = byid['BLACK']
    b15 = B['B15']
    black_at = next(s['at'] for s in b15['segments'] if s['setup'] == 'BLACK')
    assert bl['frames'] == 30 and abs(bl['frame0'] / FPS - (b15['start'] + black_at)) <= 0.5 / FPS + 1e-6, 'B15: 1.0 s of black'
    assert bl['frame1'] == fr(B['B16']['start']) and byid['S08b']['frame0'] == bl['frame1']
    for sid, w, beat in (('S04', "It's", 'B02'), ('S06a', 'The', 'B05'), ('S09b', 'small', 'B08'), ('S12', 'Pitch', 'B11'),
                         ('S10b', 'It', 'B13'), ('S14', 'Up', 'B14'), ('S05d', 'When', 'B14'), ('S19c', "Don't", 'B18')):
        assert byid[sid]['start'] <= word(beat, w)['start'] < byid[sid]['start'] + 1 / FPS, f"{sid} must cut on {w!r}"
    s19b = byid['S19b']
    assert word('B17', 'anyway.')['end'] < s19b['start'] < word('B17', 'Light')['start'] and s19b['frame1'] == fr(B['B18']['start'])
    assert byid['S06c']['frame0'] < E['dawn']['frame'] == fr(B['B07']['start']) < byid['S06c']['frame1'] == byid['S08a']['frame0']
    assert E['dawn']['segment'] == 'S06c' and byid['S08a']['frame0'] == fr(B['B07']['start'] + 0.4)
    assert byid['S11']['frame0'] == fr(B['B10']['start']) and E['pitch-cut']['frame'] == byid['S12']['frame0']
    assert byid['S13']['frame0'] == fr(B['B12']['start']) and byid['S13']['frame1'] == byid['S10b']['frame0']
    assert [b['beat'] for b in byid['S10b']['beats']] == ['B13', 'B14'] and byid['S10b']['frame1'] == byid['S14']['frame0']
    assert E['scare-peak']['frame'] == byid['S19a']['frame0'] == fr(B['B17']['start']) and E['click-beam']['frame'] == fr(B['B16']['start'])
    assert E['freeze']['frame'] == byid['FREEZE']['frame0'] == fr(B['B19']['start'])
    assert E['turned']['frame'] < byid['S19c']['frame1'] - 1 and E['cut-dont']['frame'] == byid['S19c']['frame0']
    assert E['why']['frame'] < E['turn-start']['frame'] == fr(word('B18', 'behind')['start']) < E['turned']['frame']
    assert byid['S19c']['frame1'] - E['turned']['frame'] >= 3, 'still frames before the freeze (a sharp freeze frame)'
    assert word('B18', 'me?')['end'] < byid['FREEZE']['start'] <= word('B18', 'me?')['end'] + 0.35, 'the freeze right after me?'
    assert E['blink-pov']['segment'] == 'S12' and E['blink-lens']['segment'] == 'S10b'
    for k in ('blink-pov', 'blink-lens'):  # the 6 blink frames stay inside the shot
        assert E[k]['local_frame'] + len(BLINK_LID) <= byid[E[k]['segment']]['frames'], k
    assert E['curl-start']['segment'] == E['curl-done']['segment'] == 'S02a'
    assert E['strip-off']['segment'] == 'S05c' and E['black']['frame'] == bl['frame0']
    assert E['stamp']['frame'] == 1089, 'the stamp shake stays on f1089'
    # B16: the 1.15 s of total silence after 'doors' to the scare peak on B17's first frame
    assert abs((byid['S19a']['start'] - word('B16', 'doors.')['end']) - 1.15) < 0.02
    # holds after the scare stay inside their beat. v3.1: B17's first line is 'This time, he didn't say a word.' (was 'He
    # didn't say a word.', 0.995 s after the peak); its first word comes 0.523 s after the peak, after the 12-frame peak
    # shake, so the hold is at least the house floor of 0.5 s
    assert byid['S19a']['frame0'] == fr(B['B17']['start']) and word('B17', 'This')['start'] - byid['S19a']['start'] >= 0.5
    assert fr(word('B17', 'This')['start']) >= E['scare-peak']['frame'] + 12, 'the first word after the peak shake'
    # v3: each new line sits over its picture (one sentence = one clip; the segment its words are under)
    def under(beat, sentence, sid):
        ln = line_of(beat, sentence)
        a, z = fr(ln['words'][0]['start']), fr(ln['words'][-1]['end'])
        assert byid[sid]['frame0'] <= a and z <= byid[sid]['frame1'], f"{beat} s{sentence} {ln['text']!r} is not all over {sid}"
    for beat, sentence, sid in (('B13', 1, 'S13'), ('B13', 2, 'S13'), ('B13', 3, 'S10b'), ('B14', 1, 'S10b'), ('B14', 2, 'S14'),
                                ('B14', 3, 'S14'), ('B14', 4, 'S14'), ('B14', 5, 'S14'), ('B14', 6, 'S05d'), ('B15', 1, 'S15'),
                                ('B15', 2, 'S16a'), ('B15', 3, 'S18'), ('B15', 4, 'S18'), ('B15', 5, 'S05c'), ('B16', 1, 'S08b'),
                                ('B17', 1, 'S19a'), ('B17', 2, 'S19a'), ('B17', 3, 'S19b'), ('B17', 4, 'S19b'), ('B17', 5, 'S19b'),
                                ('B18', 1, 'S20'), ('B18', 2, 'S19c'), ('B18', 3, 'S19c'), ('B18', 4, 'S19c')):
        under(beat, sentence, sid)
    assert E['switch-click']['frame'] < E['no-power']['frame']
    # v3.1, Brody's tells (S13.js A13.lower0/lower1, S14.js NOD): the hands come down from 'Then' to 'leave' and the nod
    # peaks 2-4 frames after the onset of 'Bro.', settled before 'The'
    c13, c14 = BRODY_CUES['hands-lower'], BRODY_CUES['nod']
    assert E['hands-lower']['segment'] == E['leave']['segment'] == c13['segment'] == 'S13'
    assert E['hands-lower']['frame'] == E['leave']['frame'] == fr(word('B13', 'Then')['start']), 'the hands start down on Then'
    assert E['hands-lower']['local_frame'] == c13['from_local'], (E['hands-lower']['local_frame'], c13)
    assert byid['S13']['frame0'] + c13['done_local'] == fr(word('B13', 'leave.')['start']), 'the hands are down on leave'
    assert E['nod']['segment'] == c14['segment'] == 'S14' and E['nod']['frame'] == fr(word('B14', 'Bro.')['start'])
    assert E['stare']['frame'] <= E['nod']['frame'] < E['sun-down']['frame']
    nod_on = word('B14', 'Bro.')['start'] * FPS - byid['S14']['frame0']   # the onset in S14 local frames (101.6)
    assert E['nod']['local_frame'] - 1 < c14['from_local'] < E['nod']['local_frame'], 'the event frame is the first that moves'
    assert c14['from_local'] >= nod_on - 1 and 2 <= c14['peak_local'] - nod_on <= 4, (nod_on, c14)
    assert byid['S14']['frame0'] + c14['settled_local'] < word('B14', 'The')['start'] * FPS, 'settled before The'
    assert E['dive']['frame'] < E['got-it']['frame'] < E['pop-up']['frame'] < E['toss']['frame']
    assert E['strip-slide']['frame'] < E['too-late']['frame'] and fr(word('B15', 'late.')['end']) < E['strip-off']['frame']
    assert E['jolt']['frame'] < E['stare']['frame'] < E['sun-down']['frame']

    # ---------------------------------------------------------------- the approved stills are passed through
    def seg_at(f):
        return next(s for s in segs if s['frame0'] <= f < s['frame1'])
    for st in man['frames']:
        for is_also, bt in [(False, {'beat': st['beat'], 't': st['t']})] + [(True, x) for x in st.get('also', [])]:
            T = B[bt['beat']]['start'] + bt['t']
            f = fr(T)
            s = seg_at(f)
            prev = next((p for p in segs if p['frame1'] == s['frame0']), None)
            at_cut = s.get('shot') != st['setup']
            ok = not at_cut or (f == s['frame0'] and prev and prev.get('shot') == st['setup'])
            assert ok, f"{st['file']} at {bt['beat']} {bt['t']}: the timeline shows {s['id']} there"
            host = prev if at_cut else s
            rec = {'file': st['file'], 'beat': bt['beat'], 'beat_t': bt['t'], 't': round(T, 4), 'frame': f,
                   'local': round(T - host['frame0'] / FPS, 4) + 0.0, 'local_frame': f - host['frame0']}
            if at_cut:
                rec['note'] = 'the frame at the cut (this segment\'s end edge: render it as the last frame\'s look)'
                rec['local_frame'] = host['frames'] - 1
            if is_also:
                rec['also'] = True  # the same framing again later (frames.json 'also')
            if st.get('rerender') and not is_also:
                rec['rerender'] = st['rerender']
            host['stills'].append(rec)
            if s['kind'] == 'freeze':  # the freeze holds the source clip's last frame: that frame must be this still
                src = byid[s['source']['segment']]
                src['stills'].append(dict(rec, local=round(src['dur'] - 1 / FPS, 4), local_frame=src['frames'] - 1,
                                          note=f"held by the FREEZE ({bt['beat']} t {bt['t']}): this clip's LAST frame"))
    for s in segs:
        s['stills'].sort(key=lambda r: (r['local_frame'], r['file']))
    blink_still = next(x for x in man['frames'] if x['file'] == 'S10-blink.png')
    bf = fr(B['B13']['start'] + blink_still['t']) - E['blink-lens']['frame']
    assert 0 <= bf < len(BLINK_LID) and BLINK_LID[bf] == 0, 'S10-blink must be a shut frame of blink-lens'
    pov_still = next(x for x in man['frames'] if x['file'] == 'S12-blink.png')
    assert fr(B['B11']['start'] + pov_still['t']) == E['blink-pov']['frame'], 'S12-blink = the first blink frame'
    # v3: the new moments with no still yet (frames.json beat_sheet 'new_stills'): where each lands in its segment
    for s in segs:
        for beat, entry in s.pop('_entries'):
            for ns in (entry or {}).get('new_stills', []):
                T = B[beat]['start'] + ns['t']
                f = fr(T)
                assert s['frame0'] <= f < s['frame1'], f"new still {ns['file']} at {beat} {ns['t']} is outside {s['id']}"
                s.setdefault('new_stills', []).append({'file': ns['file'], 'beat': beat, 'beat_t': ns['t'], 't': round(T, 4),
                                                       'frame': f, 'local': round(T - s['frame0'] / FPS, 4) + 0.0,
                                                       'local_frame': f - s['frame0'], 'what': ns['what'],
                                                       'status': 'to render from the animated segment (v3 moment)'})

    # ---------------------------------------------------------------- THE CREATOR'S RULE: lines ending < 0.1 s before a cut
    cut_ts = [c['t'] for c in cuts]
    near, through = [], []
    for ln in lines:
        a, z = ln['words'][0]['start'], ln['words'][-1]['end']
        inside = [c for c in cuts if a < c['t'] < z]
        for c in inside:  # a cut between two of this line's words (the line runs on over it)
            through.append({'beat': ln['beat'], 'sentence': ln['sentence'], 'speaker': ln['speaker'], 'text': ln['text'],
                            'start': round(a, 3), 'end': round(z, 3), 'cut': c['t'], 'cut_frame': c['frame'],
                            'to': c['to'], 'runs_on_ms': round((z - c['t']) * 1000)})
        nxt = min((t for t in cut_ts if t >= z), default=None)
        if nxt is not None and nxt - z < 0.1:
            c = next(c for c in cuts if c['t'] == nxt)
            near.append({'beat': ln['beat'], 'sentence': ln['sentence'], 'speaker': ln['speaker'], 'text': ln['text'],
                         'end': round(z, 3), 'cut': nxt, 'cut_frame': c['frame'], 'to': c['to'],
                         'gap_ms': round((nxt - z) * 1000)})
    gaps_all = []
    for ln in lines:
        z = ln['words'][-1]['end']
        nxt = min((t for t in cut_ts if t >= z), default=None)
        if nxt is not None:
            gaps_all.append((round((nxt - z) * 1000), ln['beat'], ln['sentence'], ln['text']))
    gaps_all.sort()

    # ---------------------------------------------------------------- v3: what changed, per segment
    v3 = {'unchanged': [s['id'] for s in segs if s['id'] in FINISHED], 'new': ['S05d'], 'retimed': [], 'segments': []}
    for s in segs:
        if s['id'] in FINISHED:
            st, v2 = 'UNCHANGED', FINISHED[s['id']]
        elif s['id'] in V2_FRAMES:
            st, v2 = 'RE-TIMED', V2_FRAMES[s['id']]
            v3['retimed'].append(s['id'])
        else:
            st, v2 = 'NEW', None
        row = {'id': s['id'], 'status': st, 'frame0': s['frame0'], 'frame1': s['frame1'], 'frames': s['frames'],
               'v2': ({'frame0': v2[0], 'frame1': v2[1], 'frames': v2[1] - v2[0]} if v2 else None)}
        v3['segments'].append(row)
    v3['reuse'] = {
        'S20': "35 frames as in v2 and locked off (one head nod keyed to 'Brody.'): the word's onset sits at local "
               "0.213 s (v2 0.220 s), so the v2 clip render/clips/S20.mp4 is usable as is (or re-render with frame0 2318)",
        'S19a': "116 frames as in v2 (two lines over it; v3.1 re-voiced the first as 'This time, he didn't say a "
                "word.', 0.523 s after the peak instead of 0.995 s; the picture is unchanged, nothing on it is keyed to "
                "the line): it is v2's S19a moved by +230 frames; reusable as is if lib/ep03-anim-g6.js's absolute "
                "frames (the breath, STILL_FRAMES) are shifted by +230 for it",
        'FREEZE': "148 frames as in v2, the CTA at the same local frames (16, 135): only its source frame moves (S19c's "
                  "last frame, f2452)",
    }

    # ---------------------------------------------------------------- every disagreement found while building this
    disagreements = [
        "Cut frames: frames.json beat_sheet (and ep03-set.js 'cut' fields) put the B05, B11, B13 and B18 cuts at 1.84, "
        "0.52, 1.79 and 1.19 s (v2); each rounded to a frame 3-14 ms INSIDE the word ('The', 'Pitch', 'It', 'Don't'). "
        "The cuts sit on the last frame boundary at or before the onset (frames.json updated; ep03-set.js still holds "
        "the old 'cut' values, which nothing reads for timing). timing.json's cut list gives the exact onsets (v3: "
        "42.068, 45.857, 51.501, 72.329, 78.446 s), which are not frame boundaries: here 42.0667, 45.8333, 51.5000, "
        "72.1333 (the gap) and 78.4333 s.",
        "B17 (v3): beats.json now lists the close ('at': 'Light', 'from the gap before Light'); the cut sits at the "
        "gap's midpoint, 72.133 s (219 ms after 'anyway.' ends 71.914, 196 ms before 'Light' 72.329), not on the word.",
        "B14 (v3): data.py/beats.json say 'cut on When to S05 at sunset'; the task's shot plan says 'cut in the gap "
        "after' Brody's line. The cut on 'When' (51.500 s) is 416 ms after 'down.' ends: both hold.",
        "B13 (v3): beats.json says Brody clamps his hands 'on his back' and says 'Then I'll just leave.' 'flat, still on "
        "his back'; the approved S13 take (S13-end.png, step 4) has him rolled onto his side toward the lens, knees "
        "drawn up. The events keep the approved staging (he lowers his hands where he lies); rolling flat again is the "
        "animator's call (more motion in the 0.62 s gap).",
        "B15 (v3): beats.json's plan has the flashlight click at 1.90 s, S16a's first frame; here it is 2 frames in "
        "(1.9667 s) so the flashlight reads first. Its plan also puts 'The flashlight has no batteries.' over the "
        "shake (2.25-2.90) while its sfx keeps every effect off the words: the rattle plays low under the line.",
        "B15 (v3): the plan's dive 5.65-6.55 (v2 4.90-6.20) is quicker; the dive's floor contact is set by ~5.85 s so "
        "its thump stays off 'I got it!' (5.916). S17/S18/S16b/S05c stills moved with their moments (S17 4.2333, "
        "S17-end 4.8667, S18 6.1667, S18-end 7.3667, S16-end 8.4333, S05-b15 9.2333).",
        "B18 (v3): Brody says 'Why? What's behind me?' with his hands still over his mouth (S19's approved pose, no "
        "lip-sync); nothing in the script lowers them, and lowering them would change the edge of his head's shadow "
        "that fix 5 measures. Kept as is; flagged for the creator.",
        "B18 (v3): v2's turn ran 37 frames from 'Don't'; v3 starts it on 'behind' (f2429) and the CTA fixes the freeze "
        "at f2453: the quarter turn gets 20 frames (0.67 s) + 4 still frames, quicker than the approved one. S19-b18.png "
        "(v2: S19c frame 22) moves to the last frame of 'behind' and needs re-rendering.",
        "B18 (v3): S20 -> S19c stays on 'Don't' (beats.json; the approved v2 cut): 'Don't turn around.' plays over what "
        "he must not turn to. The alternative, the gap after 'around.' (~79.65 s), would hold the locked-off S20 for "
        "2.4 s and give Brody's shot only 2.1 s.",
        "B14 (v3): v2's S14 opened 0.6 s before 'Up' (the boys walking to the couch); it now opens on 'Up', so the "
        "drop starts on the cut (v2's first ~17 frames are gone) and it holds 2.9 s past the jolt for Brody's two lines.",
        "B12: beats.json sfx puts 'a chair clatter and a body thud on the cut'; the stills (S13 in the air at 0.30, "
        "S13-back down at 0.54) and the state (fall 0-0.5) land him at 0.50: the clatter on the cut, the thud at 0.50.",
        "B16: ep03-set.js starts the beam drift at 2.3 s, inside 'doors.' (2.240-2.667); the script has it in the 1.15 s "
        "of silence after 'doors': the drift starts at the word's end.",
        "B06: beats.json shots (consecutive) list S06 once; the locked script's cuts (src/data.py, timing.json) make the "
        "rip a second S06 segment at 4.80 s, and the S06 module uses one lens for all its frames: two segments here "
        "(S06b jam, S06c rip + the B07 dawn), the S06c animator either continues S06b's last frame or gives the rip its "
        "own angle.",
        "B10: ep03-set.js chairStep 1.60-2.05 starts 0.17 s before 'face' (beats.json: 'On face he steps up'): kept as "
        "the anticipation; the weight lands on the word.",
        "B15: S15.png at t 0.05 shows the palm flat on the switch plate, ep03-set.js flips the toggle at 0.60: two sync "
        "events (the slap, then the dead click).",
        "B04/B06 creep: ep03-set.js ramps creep linearly per beat (B04 0 -> 0.15, B05 0.15 -> 0.2, B06 0.2 -> 1.0); the "
        "one smooth path of ep03-guest-pose.js gives S05-end k 0.147 (0.150 in the still: tips 0.029 off, 8 px), S07 "
        "0.205 (0.200: 0.044, 12 px), S07-end 0.215 (0.206: 0.079, 15 px), S05-b06 0.294 (0.515: tips 2.18 off; fix 2 "
        "re-frames that shot anyway).",
        "S11-S18 stills were staged with S11-S20-lib.js frozenMiloGuest: its left hand sits up to 0.27 off the approved "
        "S08 reveal pose (fingertips; 0.40 at a sleeve corner; head, peephole and feet identical). The S08 reveal wins: "
        "S11/S11-end shift ~70 px on screen, S13/S13-end ~49 px, S15 ~93 px; S16-S18 do not see the hand (0 px).",
        "B04 camera (beats.json): 'close on its fingers, Brody's grin soft at frame right'; the approved S05.png lens "
        "does not show Brody (fix 2 asks for the grin in frame in S05b, B06, only).",
        "B01 action says \"'Milo?' at 0.95 s\"; the measured onset is 0.967 s (S02-end's 'what' says 0.97).",
        f"The runtime is {runtime} s = {runtime * FPS:.1f} frames: the episode is {total} frames ({total / FPS:.3f} s); "
        f"the freeze absorbs the extra {total / FPS - runtime:.2f} s and the mix is padded with "
        f"{round((total / FPS - runtime) * 1000)} ms of silence.",
    ]

    rendered = sum(s['frames'] for s in segs if s['kind'] == 'clip')
    doc = {
        'fps': FPS, 'size': list(SIZE), 'story_version': STORY_VERSION, 'duration': runtime, 'frames': total,
        'rendered_frames': rendered,
        'monster': {'module': 'tools/storyboard/lib/ep03-guest-pose.js', 'frames': MON, 'blink_lid': BLINK_LID,
                    'note': f"guestAtMiloDoor(epT) f0-f{MON['black'][0] - 1} (grip, curl f18-f27, creep f229-f600.5 "
                            f"ending on the S08 reveal pose, frozen from the dawn frame f601), nothing in the black "
                            f"f{MON['black'][0]}-f{MON['black'][1] - 1}, guestAtBrodyDoor(epT) from f{MON['brody']} (the "
                            f"S19 pose, constant); blinkAt(epT) for the two 6-frame blinks (f{blinks[0]} S12, f{blinks[1]} "
                            "S10b). Every shot poses the monster through it (poseGuest), nobody poses it by hand."},
        'fixes': {str(k): v for k, v in FIXES.items()},
        'punch_ins': [],
        'shakes': [{'id': 'stamp-shake', 'frame': E['stamp']['frame'], 'frames': 6, 'px': 8, 'bump': 0.02},
                   {'id': 'peak-shake', 'frame': E['scare-peak']['frame'], 'frames': 12, 'px': 24, 'bump': 0.06}],
        'how': __doc__.strip() + "\n\nNo edit-made punch-ins in Part 3: 'small' (S09b) and the B17 close (S19b) are "
               "rendered lenses (separate segments). The frame shakes (VIDEO_RULES C4) are listed under 'shakes'.",
        'v3': v3,
        'near_cut_lines': {'rule': "THE CREATOR'S RULE: every voice line that ends less than 0.1 s before the next cut "
                                   "(the line's last measured word end -> the first cut at or after it), whole episode",
                           'lines': near, 'cut_inside_line': through,
                           'closest': [{'gap_ms': g, 'beat': b, 'sentence': n, 'text': t} for g, b, n, t in gaps_all[:6]]},
        'segments': segs, 'cuts': cuts, 'events': events, 'disagreements': disagreements,
    }
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(doc, indent=1, ensure_ascii=False) + '\n')
    print(f"wrote {out}: {len(segs)} segments, {total} frames ({rendered} rendered), "
          f"{len(cuts)} cuts, {len(events)} events; all asserts passed")
    st_of = {r['id']: r['status'] for r in v3['segments']}
    for s in segs:
        print(f"  {s['id']:7s} {st_of[s['id']]:9s} {s['kind']:6s} seg={str(s.get('seg') or '-'):2s} {s['start']:8.4f}-{s['end']:8.4f}  "
              f"f{s['frame0']:4d}-{s['frame1']:4d}  {s['frames']:4d} fr  {'+'.join(b['beat'] for b in s['beats'])}"
              f"  {'/'.join(x['phase'] for x in s['monster']['phases'])}" + (f"  fix {s['fixes']}" if 'fixes' in s else ''))
    print('cuts:')
    for c in cuts:
        g = c['gap']
        print(f"  f{c['frame']:4d} {c['t']:8.4f}  {c['from']:6s} -> {c['to']:6s} {c['kind']:7s} {c['beat']} {c['beat_local']:.4f}  "
              f"{c['sits']}; after {g['after']} (+{g['clear_after_ms']} ms), before {g['before']} (-{g['clear_before_ms']} ms)"
              + (f"  [{c['rule']}]" if 'rule' in c else ''))
    print('events:')
    for s in segs:
        print(f"  {s['id']}: " + ', '.join(f"{e['id']}@{e['local']:.3f}(f{e['local_frame']})" + ('*' if e['edit_only'] else '')
                                           for e in s['events']))
    print("near-cut lines (the creator's rule, < 100 ms):", near or 'none')
    print('a cut inside a line:', through or 'none')
    print('closest line ends before a cut:', gaps_all[:6])


if __name__ == '__main__':
    import argparse
    _ap = argparse.ArgumentParser()
    _ap.add_argument('--out', default=None, help='write the timeline here instead of edit/timeline.json (a check copy)')
    main(_ap.parse_args().out)
