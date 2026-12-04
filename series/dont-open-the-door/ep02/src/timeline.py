#!/usr/bin/env python3
"""Build edit/timeline.json for Part 2 (story v2, "Your Own Voice"): the picture cut list every later step renders from
(one rendered clip per segment, plus the edit-made black and freeze), every cut with its episode time and frame, and
every SYNC EVENT, i.e. each moment where picture and sound must land together (knocks, door jolts, blinks, the latch,
the beam landing, the switch clicks, the phone dying, the knob...).

    python3 series/dont-open-the-door/ep02/src/timeline.py

Inputs (never hand-edit the outputs; re-run this after any of them changes):
  ../audio/timing.json        the measured beat starts/ends (step 2, story_version 2) and the runtime (74.40 s)
  ../beats.json               each beat's shots (src/build.py from src/data.py) and the freeze flag
  ../audio/word_times.json    measured word starts/ends per line (episode seconds)
  ../storyboard/frames.json   'beat_sheet': per beat, the approved stills on screen and each one's span in the beat
                              ('black_to' = the picture holds full black until then); 'frames': each still's beat + t

Segments: every appearance of a setup is one segment (a setup used more than once gets ids S01a, S01b, ...; its scene
module receives params.seg 'a'/'b'/'c' and params.segment = the id). Continuous takes across beats are ONE segment
(S01a B01-B02, S05 B05-B06, S08 B11-B12, S11 B15-B18). kind: 'clip' (rendered by tools/storyboard/animate.js via
tools/storyboard/render_timeline.py into render/clips/<ID>.mp4), 'black' (B14's full black, made in the edit) or
'freeze' (B20: the S12 clip's LAST frame held, made in the edit). Edit-made segments carry frozen: true, so
render_timeline.py skips them; their frames still count. Frame math (frame-exact, no gaps, no overlaps, asserted):
  frame0 = round(start*30), frame1 = round(end*30), frames = frame1 - frame0; local time of frame i = i/30, measured
  from the segment's FIRST FRAME (frame0/30, which can sit up to half a frame off the beat time 'start').
Each segment lists 'beats': the beat-local time of its local 0 ('beat_t0': beat_t = local + beat_t0) for every beat it
covers, so a module that times itself in beat seconds (v2State(beat, t)) can convert.

Cuts: an in-beat cut comes from the beat_sheet span, except where CUT_RULES moves it off a spoken word (asserted: no cut
frame lands inside a measured word; a cut 'on' a word sits on the last frame boundary at or before its onset, so the
picture leads the word by < 1 frame). The beat_sheet must agree with the result within half a frame (asserted), so the
storyboard docs match this file.

Events: (id, anchor, picture, sound). Anchors: (beat, seconds) = beat start + seconds, snapped to its frame (t is
that frame's time, so the sound lands on the picture's frame); (beat, 'word') = that word's
measured onset; (beat, 'word', +s) = onset + s; (beat, 'word', 'end', +s) = the word's measured end + s; ('@', SEG, n)
= frame n of segment SEG. Word-anchored events follow the voice track automatically. A picture text starting with
'(edit only)' is an overlay, punch-in, black or freeze made in the edit: nobody animates it (edit_only: true). The
sound step places its effects at the SAME event times, so picture and sound stay in sync by construction. 'plan' notes
where a scene module's MOTION PLAN timed the moment differently: this file (the locked script + measured audio) wins.
"""
import json
import math
from pathlib import Path

HERE = Path(__file__).resolve().parent
EP = HERE.parent
FPS = 30
SIZE = (1080, 1920)

# In-beat cuts moved off the planned frame (beat, incoming setup) -> rule. 'after': the word's end + offset (rounded to
# the nearest frame); 'before': the last frame boundary at or before the word's onset (the cut 'on' that word).
CUT_RULES = {
    ('B04', 'S04'): ('after', 'there.', 0.10),  # planned 'on there' (mid-word): into the 0.41 s pause after the sentence
    ('B14', 'S13'): ('before', 'So'),           # the cut on 'So' out of the black (2.71 s rounds to a frame 7 ms into 'So')
    ('B19', 'S12'): ('before', 'If'),           # the cut on 'If I yell' (2.99 s rounds to a frame 11 ms into 'If')
}
# Stills that are 3D references, not on-screen frames (S10-end: the dead phone; the edit holds full black there).
REFERENCE_ONLY = {'S10-end.png'}

# The edit's B12 snap punch-in on 'nuggets' (100 -> 120%), zooming about this pixel of the S08 frame (it stays put): the
# midpoint of Brody's head and his held dead phone, as S08.js tag 'punch' (punchIn). Measured by registering the
# approved S08-punch.png against S08-b12.png (the crop is x 78, y 74, 900x1600).
NUGGETS_ZOOM, NUGGETS_FIX = 1.2, (468, 444)
# The freeze (B20, VIDEO_RULES C5): the punch-in eases out over 8 frames about FREEZE_FOCUS (fractions of the S12
# clip's last frame; that point stays put). The red circle (r 46 px, 6 px stroke) goes around the TELL, the new brass
# peephole: CIRCLE_XY in pixels of the unpunched frame (it tracks the punch). Measured on the RENDERED S12 clip's last
# frame (f55, = S12-end.png): peephole brass (429, 208), knob ball centre (548, 676), hand block x ~300-540, y ~455-735.
# Step 4 fix pass (both reviews' must-fix): C5's 120% cannot work on this approved framing. The peephole and the knob
# are 468 px apart, so keeping the circle's OUTER edge (r 46 + half the 6 px stroke = 49) at y >= 160 (F1, the top
# UI band) and the knob centre at y <= 700 (C5: the action above the card) allows at most (700 - 209) / 468 = 1.049x.
# Chosen: 1.045x about (500, 165): the circle lands at ~(426, 210) (outer edge y ~161) and the knob at ~(550, 699).
# (The review's 1.05x about (500, 220) leaves the stroke's outer edge at y ~158.) Keeping 120% would need a ~12%
# wider, re-pitched S12 (it changes the approved S12/S12-end: the creator's call, not taken here).
FREEZE_ZOOM, FREEZE_EASE_FRAMES = 1.045, 8
FREEZE_FOCUS = (round(500 / 1080, 4), round(165 / 1920, 4))
CIRCLE_XY = (429, 208)

EVENTS = [
    # ---------------------------------------------------------------- B01-B02 (S01a): the hook, the 5:59 flash-forward
    ('knock-hook', ('B01', 0.0),
     "the late third knock on frame 0: Milo's bedroom door's leaf jolts toward the lens (state.knock: keyed so the full "
     "jolt shows on f0-f1, gone by ~f6); the brass peephole already on the door. (edit) the frame shake of the scare "
     "peak (C4: 12 frames, 24 px, 6% bump), as knock-3",
     "the late third KNOCK at full level with its sub-bass thump: the same file and take as B18's third knock; its tail "
     "ducks 6 dB under the copy from 0.45 s"),
    ('blink-hook', ('B01', 'me.'),
     "the brass lens goes dark for exactly 4 frames from the word's onset frame (setOpen 0) and comes back: it blinks",
     'a tiny dry brass tick'),
    # B02: S01a holds: nothing moves, the slow push-in goes on; the hard cut 0.5 s after 'that' is the beat's end.
    # ---------------------------------------------------------------- B03 (S02, then S03 at 1.2 s)
    ('card-3h', ('B03', 0.0),
     "(edit only) on the cut back: the big centre card '3 HOURS EARLIER' under a large clock spinning back 5:59 -> 3:01, "
     "held 1.0 s over Part 1's freeze, then the clock shrinks into the corner ('3:01 AM'); the top label 'DON'T OPEN THE "
     "DOOR - PART 2' fades in (0.25 s) and the tally 'RULES BROKEN: 1' shows. Under it Part 1's freeze holds: breathing "
     "only, Brody's wrist creeps the last few degrees",
     '(none at the cut: the latch click is at 0.35 s, see latch)'),
    ('latch', ('B03', 0.35),
     "the latch gives: the leaf kicks a hair and the swing starts (closetOpen, EASE.inOut 0.35-1.20); Part 1's brass "
     "glint between the slats starts to fade as the leaf moves (glintK)",
     "latch click (Part 1's latch file), then a short hinge creak through the swing"),
    ('glint-gone', ('B03', 0.60),
     "Part 1's glint is gone for good (faded 0.35-0.60, never comes back); the closet interior is the real one",
     '(none: under the creak)'),
    ('ta-da', ('B03', 1.10),
     "Brody (let go of the leaf ~0.90 by the front door) has his big ta-da arm up at the open closet; Milo has lowered his "
     "reaching hand (0.40-0.90) and holds the phone out at arm's length (0.50-1.00): the beam has poured in over Part 1's "
     "torn scrap on the closet floor and onto the coat hems (S02-end)",
     '(none)'),
    ('coats-sway', ('@', 'S03', 0),
     "S03's first frame (the cut at 1.2 s): the coats in the beam still sway a little from the swing and settle by ~0.85 s "
     "local; 0.85 s of silence before the line",
     'hangers clink as the air moves (from the end of the swing into the first ~0.5 s of S03), then dead quiet (no hum)'),
    ('beam-drift', ('B03', 'Just'),
     "the beam drifts slowly across the coat hems (parka -> puffer -> back to the gap between them) through 'Just coats.'",
     '(voice)'),
    ('beam-climb', ('B03', 'coats.', 'end', 0.0),
     "Milo's arm lifts: the beam climbs the back wall from the hems past the coats; the camera tilts up with it",
     '(none: silence)'),
    # ---------------------------------------------------------------- B04 (S03 to the cut at 9.80 s, then S04a)
    ('beam-lands', ('B04', 0.0),
     "the beam lands on the brass peephole in its ring of fresh cracked plaster, exactly where Part 1's glint was (3% "
     "overshoot, settled by B04 0.15); the brass flares ~0.3 s with Part 1's glint look ('that glint was this'), then "
     "settles to plain brass; the hot core up by ~0.25. Then dead still: 0.6 s of silence, then the line",
     '(none: silence, the drone only)'),
    ('blink-wall', ('@', 'S04a', 2),
     "the slow blink, in the pause after 'never there.': the lens closes over 2 frames (S04a f2-f3), stays dark 6 frames "
     "(f4-f9, 9.933-10.100 s, all before 'It's' at 10.115 s), opens over 2 frames (f10-f11); then dead still in the "
     "light through 'It's behind that wall.' (S04-blink = a dark frame)",
     'a dry brass tick on the close (f2)'),
    # ---------------------------------------------------------------- B05-B06 (S05, one take)
    ('strip-2-in', ('B05', 0.0),
     "(edit only) the rule 2 strip '2. IF IT KNOCKS 3 TIMES, NEVER ANSWER. ANSWERING LETS IT IN.' slides in over the "
     "front door's upper half, held to the end of B05. Under it S05 is locked off on the shut front door: nothing moves "
     "(the beam's spill on the leaf flickers 1-2%)",
     'paper rustle'),
    ('circle-rule2', ('B05', 'let'),
     "(edit only) the red marker circle draws around 'ANSWERING LETS IT IN' on 'let it in'",
     'marker squeak'),
    ('strip-2-out', ('B06', 0.0),
     '(edit only) the rule 2 strip slides off (0.00-0.24)',
     '(none: the pan is silent)'),
    ('pan-start', ('B06', 0.24),
     "the slow pan right starts (EASE.inOut to pan-lands: ~54 deg of yaw, the camera drifts 0.8 down the hall and rises "
     "1.0, fov 66 -> 60); BOTH doors must stay in frame until 'doors.' ends (17.270 s = S05 local 5.50)",
     '(none: the pan is silent)'),
    ('circle-front-door', ('B06', 'switched'),
     "(edit only) a red marker circle lands on the front door, and the red arrow arcs through the air to the closet leaf "
     "over 'switched' (S05-arrow); the overlay tracks the doors through the pan",
     '(none)'),
    ('circle-closet', ('B06', 'doors.'),
     '(edit only) the arrow lands: a second red circle on the open closet leaf (door to door)',
     '(none)'),
    ('arrow-gone', ('B06', 'dark.'),
     "(edit only) the arrow and both circles are gone by 'dark'",
     '(none)'),
    ('pan-lands', ('B06', 'dark.', 'end', 0.05),
     "the pan settles on the open closet glowing with the beam, its back wall lit around the peephole (S05-end); hold to "
     "the cut. 'It only moves in the dark.' starts mid-pan (17.686 s, ~70% of the pan) and ends on the landing",
     '(none)'),
    # ---------------------------------------------------------------- B07 (S04b)
    ('copy-wall', ('B07', 'Love'),
     "nothing moves: the lens holds dead still in the beam (no blink, no reaction; a 1-2 px hand tremor at most); the 2% "
     "push only",
     "(voice) GUEST-MILO through the closet's back wall (wall muffle, centred); the drone thins out"),
    # ---------------------------------------------------------------- B08 (S06)
    ('bro-bob', ('B08', 'Bro.'),
     'Brody (already turned to Milo across the cut) gives a small head bob on "Bro."',
     '(voice)'),
    ('why-nod', ('B08', 'Why'),
     "Brody's 4 Hz syllable nod through 'Why are you in the wall?'",
     '(voice)'),
    ('milo-turn', ('@', 'S06', 36),
     "Milo's head starts the slow turn to Brody (EASE.inOut ~41 deg, his eyes lead by 0.15 s), done by S06 local 2.20 "
     "(f66), then dead still to the cut (S06-end)",
     '(none)'),
    ('wall-tilt', ('B08', 'wall?'),
     "Brody's small head tilt lands on 'wall'; with it the script's thumb jab at the wall (B08 body: 'jabs a thumb at the "
     "wall, head tilted'), a short jab back toward the closet, the hand back on his thigh by ~f63 so S06/S06-end hold",
     '(voice)'),
    ('boop', ('B08', 'wall?', 'end', 0.0),
     "nothing new on the sound: Brody holds the tilt, Milo is still turning (his look lands ~0.36 s later, then 0.15 s "
     "dead still: the 0.5 s reaction)",
     "a small comic 'boop' just after 'wall' (the friend-gag sound); the drone dips under the gag"),
    # ---------------------------------------------------------------- B09 (S07)
    ('eyes-door', ('B09', 'door.'),
     "on 'door' his eyes slide right toward the front door (3 frames); the head follows ~11 deg over 0.4 s (EASE.out) "
     "(S07-door)",
     "(voice; 'door' red in the captions)"),
    ('eyes-back', ('B09', 'too.'),
     "on 'too' the eyes snap back to the wall (2 frames); the head eases back over 0.5 s; hold to the cut",
     '(voice)'),
    # ---------------------------------------------------------------- B10 (S04c)
    ('strip-4-in', ('B10', 0.0),
     "(edit only) the rule 4 strip '4. IF YOU HEAR YOUR OWN VOICE, DON'T ANSWER.' slides in above the peephole (the dark "
     "y ~200-540), held the whole beat. Under it S04c is locked off: nothing moves; 0.5 s hold after 'So I don't.'",
     'paper rustle'),
    ('circle-rule4', ('B10', 'four.'),
     "(edit only) the red marker circle draws around the rule 4 strip from 'four'",
     'marker squeak'),
    # ---------------------------------------------------------------- B11-B12 (S08, one take)
    ('clock-303', ('B11', 0.0),
     "(edit only) the corner clock reads '3:03 AM' (no flip) and the battery icon '61%' sits by the propped phone. Under "
     "it Brody's right (wristband) arm swings up beside the switch, his head turning to it (0.00-0.12)",
     '(none)'),
    ('click-1', ('B11', 0.15),
     "the toggle goes down under Brody's hand: nothing lights (S08)",
     'light-switch click 1 over dead silence (no hum comes back)'),
    ('click-2', ('B11', 0.50),
     'the toggle goes back up: nothing',
     'light-switch click 2'),
    ('shrug', ('B11', 'power.'),
     "Brody's head is back round (by 'No') and his arm comes down (by S08 local 1.4) with a shrug, its apex on 'power' "
     "(the script: 'hopeful flick, then a shrug'); Milo looks at his propped phone through the line",
     '(voice)'),
    ('phone-up', ('B12', 0.0),
     "Brody's left hand brings his dead black phone up beside his head, screen to the lens, by B12 0.3 (S08-b12); Milo "
     "looks at it; hold",
     '(none)'),
    ('sag', ('B12', 'dead.'),
     "Brody's shoulders sag (mourning his order: the script's body cue)",
     '(voice)'),
    ('punch-nuggets', ('B12', 'nuggets.'),
     f"(edit only) snap punch-in 100 -> {round(NUGGETS_ZOOM * 100)}% on the word's frame about the pixel "
     f"{NUGGETS_FIX} of the S08 frame (between Brody's head and his phone: S08-punch), held to the cut; the name tag "
     "'BRODY - SURVIVAL SKILLS: -1' pops beside his head (right edge <= x 920)",
     '(none)'),
    ('womp', ('B12', 'nuggets.', 'end', 0.03),
     "(nothing new: Brody's comic look is dead still on the frame before it and holds)",
     "a tiny sad 'womp' just after 'nuggets'"),
    # ---------------------------------------------------------------- B13 (S09, the time-lapse, locked off)
    ('race-start', ('B13', 0.0),
     "(edit only) the corner clock starts racing 3:03 -> 5:58 and the battery icon 61% -> 1%. Under it Brody gets up and "
     "walks out of the hall to the couch's left end (0.0-1.0, right of Milo's line); Milo never moves",
     'a soft time-lapse whoosh starts (under the lead and the line)'),
    ('flop', ('B13', 1.0),
     'Brody flops onto the couch; he lies still, eyes open (the printed grin), settling',
     '(none: under the whoosh)'),
    ('asleep', ('B13', 'asleep'),
     "'the hard cut on asleep' is a decal swap in the locked-off frame (NOT a camera cut): Brody's eyes-closed decal "
     "(BRODY_ASLEEP) from the word's frame, held to the end (S09-end)",
     "(voice; 'asleep' yellow)"),
    ('race-lands', ('B13', 'couch.', 'end', 0.0),
     "(edit only) the racing clock lands on '5:58 AM' and the battery on '1%' (red) as the line ends; then 0.85 s on "
     "Brody asleep",
     'the time-lapse whoosh stops dead; then silence'),
    # ---------------------------------------------------------------- B14 (S10, black, S13a)
    ('battery-1', ('B14', 0.0),
     "(edit only) the battery '1%' blinks on the propped phone's screen. Under it S10 locked off: the phone on, motes "
     "drift in the shaft; nothing else moves",
     '(none)'),
    ('phone-dies', ('B14', 0.30),
     "(edit only) the phone dies = the hard cut to FULL BLACK on this frame (one cut, no flicker; the battery icon dies "
     "with it). S10's last rendered frame (f8) still shows the phone ON; S10-end is only the 3D reference",
     'a tiny electronic fall-off as the phone dies, then total digital silence (no room tone); the drone cuts dead'),
    ('so-cut', ('@', 'S13a', 0),
     "the cut out of the black to S13a, one frame before 'So' (the cut on 'So'): Milo on the hall floor in the dark, his "
     "arms forward on his knees, the worried decal, eyes on the dark closet",
     "(voice: 'So I keep my mouth shut.')"),
    ('hands-rise', ('B14', 2.75),
     "both hands start up toward his mouth (EASE.inOut); the decal swaps to scared at k 0.5 (S13 at B14 3.2: under his "
     "chin, k ~0.5)",
     '(none)'),
    ('hands-clamp', ('B14', 'shut.'),
     "both hands clamp over his mouth: the contact (k 1, a 3-8% overshoot settling in 0.1-0.35 s) lands on 'shut' "
     "(C3: the apex on the stressed word); then held, a small breath only",
     "(voice; 'shut' stressed; no effect)"),
    # ---------------------------------------------------------------- B15-B18 (S11, one locked take, the slow push)
    ('copy-closet', ('B15', 'Bro?'),
     "Brody asleep, eyes shut; nothing moves but the slow push",
     "(voice) GUEST-BRODY from the closet's back wall, far down the hall (wall muffle, centre, far)"),
    ('stir', ('B15', 'at?'),
     "Brody stirs: one hand shifts on the couch (the script) with a small head roll toward the lens and back (~0.08 rad, "
     "the plan); eyes stay shut; then 0.6 s of stillness",
     '(voice), then 0.6 s of silence'),
    ('lazy-arm', ('B16', 'Couch,'),
     "eyes stay shut (the asleep decal): his LEFT arm starts its lazy lift on 'Couch,', up by B16 0.9 (S11-b16), held "
     "up through the line",
     '(voice) BRODY dry and close; no comic sound, silence after it'),
    ('asleep-tag', ('B16', 'Couch,', 0.0),
     "(edit only) the small white italic '(ASLEEP)' tag above the caption",
     '(none)'),
    ('arm-down', ('B17', 0.0),
     'the lazy arm sinks back to the couch over B17 0.0-1.0; then a still hold, only the push moves',
     '(none)'),
    ('stamp', ('B17', 'voice.'),
     "(edit only) the 'RULE 4: BROKEN' stamp slams in at centre (S11's clear zone x ~300-910, y ~240-470) with the small "
     "stamp shake (C4: 6 frames, 8 px, 2%), then flies into the corner tally, which ticks to 'RULES BROKEN: 2'",
     "the stamp's dry thud"),
    ('knock-1', ('B18', 0.20),
     "KNOCK 1 on Milo's bedroom door: its leaf jolts (state.knock); the new brass peephole is on the door from this frame "
     "(it switched doors in the dark); Brody sleeps on. (edit) the red marker arrow draws from the hall mouth (the "
     "closet) to the bedroom door; knock counter dot 1; the clock flips to '5:59 AM'; sound caption 'KNOCK.'",
     "KNOCK 1 on the bedroom door (the signature knock, left of centre)"),
    ('knock-2', ('B18', 0.75),
     "KNOCK 2: the leaf jolts; Brody's decal swaps to awake and he starts to sit up (0.75-1.35, EASE.inOut), swinging "
     "round on his hips to face the door, his head turning to it. (edit) counter dot 2; sound caption 'KNOCK.'",
     'KNOCK 2'),
    ('sat-up', ('B18', 1.35),
     'Brody has sat up facing the bedroom door, leaning a little toward it (S11-b18); held to the cut (S11-end)',
     '(none)'),
    ('knock-3', ('@', 'S01b', 0),
     "THE CUT on the late third knock: S01b frame 0 (the hook's take): the bedroom door's leaf jolts toward the lens "
     "(full on f0-f1, gone by ~f6). (edit) counter dot 3 (bigger, red), the red arrow gone at the cut, sound caption "
     "'KNOCK.' (bigger, red), the frame shake of the scare peak (C4: 12 frames, 24 px, 6% bump). Then a 0.5 s hold",
     "the late third KNOCK: the loudest sound in the episode, with its sub-bass (the scare peak); its tail rings into the "
     "0.5 s hold; the same file and take as knock-hook"),
    ('blink-door', ('B18', 'me.'),
     "the brass lens goes dark for exactly 4 frames from the word's onset frame and comes back (as blink-hook; in this "
     "use of the take 'me' falls 1 frame later than in B01)",
     'a tiny dry brass tick'),
    # ---------------------------------------------------------------- B19 (S13b, then S12 on 'If')
    ('frozen-milo', ('B19', 0.0),
     "S13b: Milo, both hands clamped over his mouth, eyes wide (the scared decal), DEAD STILL but for a held breath. No "
     "head turn (the script: 'doesn't move'; the approved S13-end at B19 2.90 has the head square)",
     '(none: silence under the lines)'),
    ('hand-rises', ('B19', 'If'),
     "the cut on 'If' lands one frame before it: Brody at the bedroom door, his right (wristband) hand rising from his "
     "side toward the knob (EASE.inOut over ~0.9 s) (S12)",
     '(voice)'),
    ('knob-grab', ('B19', 'too.'),
     "the wristband hand closes on the knob on the word's frame; the wrist then twists 0 -> 0.42 rad (a quarter of a "
     "knob turn) until knob-turned",
     'a knob rattle as the hand closes on it'),
    ('knob-turned', ('@', 'S12', 52),
     "the twist is done (0.42 rad): the hand holds DEAD STILL f52-f55, so the last frame (f55, the freeze frame) is "
     "sharp, with no motion blur (S12-end)",
     "(none: the rattle's tail)"),
    # ---------------------------------------------------------------- B20 (the freeze)
    ('freeze', ('B20', 0.0),
     f"(edit only) FREEZE on the S12 clip's last frame for the rest of the video: a red flash RGB(200,0,0) at 60% for 3 "
     f"frames, then an 18% red tint + vignette; the {FREEZE_ZOOM * 100:g}% punch-in eased out over "
     f"{FREEZE_EASE_FRAMES} frames about freeze_focus; the red circle (r 46, 6 px) around the peephole (circle_xy) "
     "tracking the punch; the end card '1K LIKES = PART 3' pops with a 0.32 s bounce; captions, top label and corner "
     "tally off (C5; the clock stays)",
     'the freeze stinger (a 0.5 s dry hit with a short tail) on this frame; no music after it (the CTA over silence: '
     "the creator's decision)"),
    ('cta', ('B20', 'Hit'),
     "(edit only) the CTA darken (40%) + 3 px blur below the card's top edge - 20 px (60 px feather, 4-frame ramp); the "
     "frozen hand and peephole above it stay sharp",
     "(voice) the CTA; 'my door.' hands straight over to the hook's knock on the loop"),
]

# Where a scene module's MOTION PLAN timed a moment differently (plan time, local to the module's own clock); listed in
# the event as 'plan' so the animators see what moved. Text only: the event time above is the one to follow.
PLAN_NOTES = {
    'blink-wall': "S04.js: 'B04 (2.22 s) the blink at 0.20-0.40 s' with the cut at 9.55 s; the cut is now 9.80 s and S04a "
                  'runs 1.97 s, so the blink is at S04a 0.067-0.367 s (episode 9.867-10.167)',
    'pan-start': "S05.js: 'switched doors (~4.5-5.1 s)' and 'It only moves in the dark. from ~6.9 s': measured 'switched' "
                 "4.62-5.06, 'doors.' 5.06-5.50, 'It' 5.92, 'dark.' 7.02-7.35 (S05 local)",
    'wall-tilt': "S06.js has no thumb jab (Brody's right hand rests on his thigh): beats.json B08 asks for one",
    'shrug': "S08.js has no shrug (only 'his head comes back round by 0.8; his arm comes down by 1.4')",
    'sag': 'S08.js does not time the shoulder sag (beats.json B12 body cue)',
    'asleep': "S09.js: '~1.7 asleep'; measured onset 43.560 s = B13 1.64 (S09-end at B13 1.75 is after it: still valid)",
    'so-cut': "S13.js/frames.json: 'the shot starts on So (2.71)' = a frame 7 ms INTO 'So'; now B14 2.687 (frame 1445)",
    'hands-clamp': "S13.js: 'the hands rise 2.75-3.55 and are clamped by shut (3.64)': the contact now lands ON 'shut' "
                   '(B14 3.64), 3 frames later',
    'stir': "S11.js: 'a small head roll on at'; beats.json B15: 'one hand moves on the couch'",
    'lazy-arm': "S11.js: 'the left arm lifts lazily 0.3-0.9 s': 'Couch,' starts at B16 0.236 s (S11-b16 at 0.9 still holds)",
    'frozen-milo': "S13.js B19: 'on the first word his eyes flick toward the living-room end as a head turn of ~0.15 rad, "
                   "then hold': dropped (the script says he doesn't move; S13-end, approved at B19 2.90, has no turn)",
    'hand-rises': "S12.js: 'from If at 2.986 s'; the cut is now B19 2.963 (frame 2035), so S12 runs 1.867 s and 'If' is "
                  'at S12 local 0.023',
    'knob-grab': "S12.js: '~1.22 (too) the hand closes on the knob' (from 2.986); measured 'too.' = S12 local 1.247",
    'knob-turned': "S12.js: 'the wrist twists 1.22-1.85 s' (to the last frame): now done by f52 (1.733) and held, so the "
                   'freeze frame carries no motion blur',
    'blink-door': "S01.js: 'in B18 the same take's me falls at take time 1.71 s': with the cut on frame 1827 (60.900) it "
                  'is 1.700 s (f51)',
    'knock-3': "frames.json/S11.js: the cut at B18 1.85 s (60.890) rounds to frame 1827 (60.900)",
    'latch': "beats.json B02 sfx says 'On the cut to B03: Part 1's closet latch click'; B03's action, sfx, the state "
             "(latch 0.35) and S02.js put it at 0.35 s, with the picture: 0.35 s here",
}


def fr(t):
    """The frame index of a time on the timeline (round half up, guarded against float noise)."""
    return int(math.floor(t * FPS + 0.5 + 1e-7))


def main():
    timing = json.loads((EP / 'audio' / 'timing.json').read_text())
    bj = json.loads((EP / 'beats.json').read_text())
    lines = json.loads((EP / 'audio' / 'word_times.json').read_text())['lines']
    man = json.loads((EP / 'storyboard' / 'frames.json').read_text())
    beats = bj['beats']
    B = {b['id']: b for b in beats}
    # the measured beat times (timing.json) are the source; beats.json must agree
    for b in beats:
        tb = timing['beats'][b['id']]
        assert abs(tb['start'] - b['start']) < 1e-6 and abs(tb['end'] - b['end']) < 1e-6, f"{b['id']}: beats.json != timing.json"
    runtime = timing['runtime']
    total = fr(runtime)
    assert abs(runtime - beats[-1]['end']) < 1e-6

    words = [dict(w, beat=ln['beat'], sentence=ln['sentence']) for ln in lines for w in ln['words']]
    words.sort(key=lambda w: w['start'])

    def word(beat, w, n=1):
        hits = [x for x in words if x['beat'] == beat and x['w'] == w]
        if len(hits) < n:
            raise KeyError(f"{beat}: no word {w!r} (#{n}) in {[x['w'] for x in words if x['beat'] == beat]}")
        return hits[n - 1]

    # ---------------------------------------------------------------- spans from the storyboard's beat_sheet
    setup_of = {f['file']: f['setup'] for f in man['frames']}
    rows = man['beat_sheet']
    assert [r['beat'] for r in rows] == [b['id'] for b in beats], 'beat_sheet must list every beat in order'
    spans = []  # (setup, beat, beat-local from, kind)
    for r in rows:
        b = B[r['beat']]
        on = []
        for f in r['frames']:
            su = setup_of[f['file']]
            kind = 'freeze' if b.get('freeze') else 'clip'
            spans.append((su, r['beat'], float(f['from']), kind))
            on.append(su)
            if 'black_to' in f:
                spans.append(('BLACK', r['beat'], float(f['to']), 'black'))
        dedup = [s for i, s in enumerate(on) if s not in on[:i]]
        assert dedup == b['shots'], f"{r['beat']}: beat_sheet shows {dedup}, beats.json lists {b['shots']}"

    # each span's start -> a cut time (episode s) and frame; CUT_RULES move in-beat cuts off spoken words
    cuts_moved = []
    starts = []
    for su, beat, frm, kind in spans:
        t_plan = B[beat]['start'] + frm
        rule = CUT_RULES.get((beat, su))
        if rule and rule[0] == 'after':
            w = word(beat, rule[1])
            f0 = fr(w['end'] + rule[2])
        elif rule and rule[0] == 'before':
            w = word(beat, rule[1])
            f0 = int(math.floor(w['start'] * FPS + 1e-7))
        else:
            f0 = fr(t_plan)
        if rule:
            # the storyboard's beat_sheet span must already say the same (the docs agree with this file)
            assert abs((f0 / FPS - B[beat]['start']) - frm) <= 0.5 / FPS + 1e-6, \
                f"{beat} {su}: frames.json beat_sheet says from {frm}, the cut rule gives {f0 / FPS - B[beat]['start']:.3f}"
            cuts_moved.append((beat, su, rule, f0))
        starts.append((su, beat, kind, f0, round(t_plan, 4)))
    # merge continuous appearances of one setup (a span that starts at its beat's start right after the same setup)
    apps = []
    for su, beat, kind, f0, t_plan in starts:
        if apps and apps[-1]['setup'] == su and apps[-1]['kind'] == kind and f0 == fr(B[beat]['start']):
            apps[-1]['beat_ids'].append(beat)
            continue
        apps.append({'setup': su, 'kind': kind, 'frame0': f0, 'beat_ids': [beat]})
    for a, nxt in zip(apps, apps[1:] + [None]):
        a['frame1'] = nxt['frame0'] if nxt else total
    # ids: one segment per appearance, letters for a setup used more than once
    count = {}
    for a in apps:
        if a['kind'] == 'clip':
            count[a['setup']] = count.get(a['setup'], 0) + 1
    seen, segs = {}, []
    for a in apps:
        f0, f1 = a['frame0'], a['frame1']
        if a['kind'] == 'clip':
            k = seen.get(a['setup'], 0)
            seen[a['setup']] = k + 1
            letter = 'abcdefgh'[k] if count[a['setup']] > 1 else None
            sid = a['setup'] + (letter or '')
            seg = {'id': sid, 'kind': 'clip', 'shot': a['setup'], 'scene': f"scenes/ep02/{a['setup']}.js", 'seg': letter,
                   'clip': f'render/clips/{sid}.mp4'}
        elif a['kind'] == 'black':
            seg = {'id': 'BLACK', 'kind': 'black', 'frozen': True, 'rgb': [0, 0, 0],
                   'note': "full black made in the edit (B14: the phone dies at 0.3 s, one cut, no flicker; 'Now it can move.' "
                           'over it); nothing to render'}
        else:
            src = segs[-1]
            assert src['kind'] == 'clip' and src['shot'] == a['setup'], 'the freeze must hold the clip before it'
            seg = {'id': 'FREEZE', 'kind': 'freeze', 'frozen': True, 'shot': a['setup'],
                   'source': {'segment': src['id'], 'clip': src['clip'], 'local_frame': src['frames'] - 1,
                              'frame': src['frame1'] - 1},
                   'note': f"the last frame of the {src['id']} clip held to the end, made in the edit (red flash, "
                           f"{FREEZE_ZOOM * 100:g}% punch-in about freeze_focus, the circle at circle_xy, the end card)"}
        seg.update({'start': round(f0 / FPS, 4), 'end': round(f1 / FPS, 4), 'frame0': f0, 'frame1': f1, 'frames': f1 - f0,
                    'dur': round((f1 - f0) / FPS, 4)})
        # beat-local time at this segment's local 0, for every beat it covers
        seg['beats'] = []
        for bid in [b['id'] for b in beats]:
            bf0, bf1 = fr(B[bid]['start']), fr(B[bid]['end'])
            if bf0 < f1 and bf1 > f0:
                seg['beats'].append({'beat': bid, 'local_from': round((max(bf0, f0) - f0) / FPS, 4),
                                     'local_to': round((min(bf1, f1) - f0) / FPS, 4),
                                     'beat_t0': round(f0 / FPS - B[bid]['start'], 4)})
        seg['events'] = []
        segs.append(seg)

    # ---------------------------------------------------------------- frame-exact asserts
    assert segs[0]['frame0'] == 0 and segs[-1]['frame1'] == total == 2232, (segs[0]['frame0'], segs[-1]['frame1'], total)
    for a, b in zip(segs, segs[1:]):
        assert a['frame1'] == b['frame0'], f"gap/overlap between {a['id']} and {b['id']}"
    for s in segs:
        assert s['frames'] > 0 and s['frames'] == fr(s['end']) - fr(s['start']), s['id']
        assert round(s['dur'] * FPS) == s['frames'], s['id']   # animate.js renders round(dur*fps) frames
    assert sum(s['frames'] for s in segs) == total
    assert len({s['id'] for s in segs}) == len(segs)

    # ---------------------------------------------------------------- cuts: none inside a spoken word
    cuts = []
    for a, b in zip(segs, segs[1:]):
        f = b['frame0']
        t = f / FPS
        inside = [w for w in words if w['start'] < t < w['end']]
        assert not inside, f"cut {a['id']} -> {b['id']} at {t:.3f} lands inside {inside[0]['w']!r}"
        prev = max((w for w in words if w['end'] <= t), key=lambda w: w['end'], default=None)
        nxt = min((w for w in words if w['start'] >= t), key=lambda w: w['start'], default=None)
        beat = next(x for x in beats if fr(x['start']) <= f < fr(x['end']))
        moved = next((m for m in cuts_moved if m[3] == f), None)
        cuts.append({
            'frame': f, 't': round(t, 4), 'from': a['id'], 'to': b['id'],
            'kind': 'freeze' if b['kind'] == 'freeze' else ('beat' if f == fr(beat['start']) else 'in-beat'),
            'beat': beat['id'], 'beat_local': round(t - beat['start'], 4),
            'gap': {'after': prev and f"{prev['beat']} {prev['w']!r} ends {prev['end']:.3f}",
                    'before': nxt and f"{nxt['beat']} {nxt['w']!r} starts {nxt['start']:.3f}",
                    'clear_after_ms': prev and round((t - prev['end']) * 1000),
                    'clear_before_ms': nxt and round((nxt['start'] - t) * 1000)},
            **({'rule': f"{moved[2][0]} {moved[2][1]!r}" + (f" +{moved[2][2]:.2f} s" if len(moved[2]) > 2 else '')} if moved else {}),
        })

    # ---------------------------------------------------------------- events
    byid = {s['id']: s for s in segs}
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
        beat = next(x for x in beats if fr(x['start']) <= f < fr(x['end']))
        edit_only = picture.startswith('(edit only)')
        ev = {'id': eid, 't': t, 'frame': f, 'segment': seg['id'], 'local': round(t - seg['frame0'] / FPS, 4) + 0.0,
              'local_frame': f - seg['frame0'], 'beat': beat['id'], 'beat_local': round(t - beat['start'], 4) + 0.0,
              'anchor': desc, 'edit_only': edit_only, 'picture': picture, 'sound': sound}
        if eid in PLAN_NOTES:
            ev['plan'] = PLAN_NOTES[eid]
        assert 0 <= ev['local_frame'] < seg['frames'] and ev['local'] >= 0, eid
        if seg['kind'] != 'clip':
            assert edit_only, f'{eid}: only edit-only events can sit in {seg["id"]}'
        events.append(ev)
        seg['events'].append({k: ev[k] for k in ('id', 'local', 'local_frame', 't', 'frame', 'edit_only', 'picture', 'sound')
                              } | ({'plan': ev['plan']} if 'plan' in ev else {}))
    assert len({e['id'] for e in events}) == len(events)
    assert all(not e['picture'].startswith('(edit only)') or e['edit_only'] for e in events)
    E = {e['id']: e for e in events}

    # ---------------------------------------------------------------- the locked script's timings
    bl = byid['BLACK']
    w_now, w_move = word('B14', 'Now'), word('B14', 'move.')
    assert bl['start'] <= w_now['start'] and w_move['end'] <= bl['end'], "'Now it can move.' must sit entirely over the black"
    assert byid['S13a']['start'] <= word('B14', 'So')['start'] < byid['S13a']['start'] + 1 / FPS, "S13a must cut on 'So'"
    assert byid['S12']['start'] <= word('B19', 'If')['start'] < byid['S12']['start'] + 1 / FPS, "S12 must cut on 'If'"
    s04a = byid['S04a']
    assert word('B04', 'there.')['end'] < s04a['start'] < word('B04', "It's")['start'], 'B04 cut: in the pause after there.'
    dark0, dark1 = s04a['frame0'] + 4, s04a['frame0'] + 9  # blink-wall's 6 dark frames
    assert E['blink-wall']['frame'] == s04a['frame0'] + 2 and dark1 / FPS < word('B04', "It's")['start'], 'the dark blink inside the pause'
    assert E['knock-3']['frame'] == byid['S01b']['frame0'] and abs(E['knock-3']['beat_local'] - 1.85) <= 0.5 / FPS + 1e-6
    for k, kt in (('knock-1', 0.2), ('knock-2', 0.75)):
        assert E[k]['segment'] == 'S11' and abs(E[k]['beat_local'] - kt) <= 0.5 / FPS + 1e-6
    assert E['phone-dies']['frame'] == bl['frame0'], 'the phone dies on the first black frame'
    assert E['freeze']['frame'] == byid['FREEZE']['frame0']
    assert E['knob-turned']['frame'] < byid['S12']['frame1'] - 1 and E['knob-grab']['frame'] < E['knob-turned']['frame']
    # holds after scares stay inside their beat
    assert byid['S01b']['frame1'] == fr(B['B18']['end']) and E['knock-3']['beat'] == 'B18'

    # ---------------------------------------------------------------- the approved stills are passed through
    def seg_at(f):
        return next(s for s in segs if s['frame0'] <= f < s['frame1'])
    for st in man['frames']:
        for bt in [{'beat': st['beat'], 't': st['t']}] + st.get('also', []):
            if st['file'] in REFERENCE_ONLY:
                continue
            f = fr(B[bt['beat']]['start'] + bt['t'])
            s = seg_at(f)
            prev = next((p for p in segs if p['frame1'] == s['frame0']), None)
            ok = s.get('shot') == st['setup'] or (f == s['frame0'] and prev and prev.get('shot') == st['setup'])
            assert ok, f"{st['file']} at {bt['beat']} {bt['t']}: the timeline shows {s['id']} there"
    blink_still = next(x for x in man['frames'] if x['file'] == 'S04-blink.png')
    assert dark0 <= fr(B['B04']['start'] + blink_still['t']) <= dark1, 'S04-blink must be a dark frame of blink-wall'

    rendered = sum(s['frames'] for s in segs if s['kind'] == 'clip')
    doc = {
        'fps': FPS, 'size': list(SIZE), 'story_version': 2, 'duration': runtime, 'frames': total, 'rendered_frames': rendered,
        'freeze_focus': list(FREEZE_FOCUS), 'circle_xy': list(CIRCLE_XY),
        'punch_ins': [
            {'id': 'punch-nuggets', 'segment': E['punch-nuggets']['segment'], 't': E['punch-nuggets']['t'],
             'frame': E['punch-nuggets']['frame'], 'to_frame': byid['S08']['frame1'], 'zoom': NUGGETS_ZOOM, 'snap': True,
             'fix_px': list(NUGGETS_FIX), 'note': "edit only: B12's snap punch-in on 'nuggets' (no camera move, no cut), held to the cut"},
            {'id': 'punch-freeze', 'segment': 'FREEZE', 't': E['freeze']['t'], 'frame': E['freeze']['frame'], 'to_frame': total,
             'zoom': FREEZE_ZOOM, 'ease_out_frames': FREEZE_EASE_FRAMES,
             'fix_px': [round(FREEZE_FOCUS[0] * SIZE[0]), round(FREEZE_FOCUS[1] * SIZE[1])],
             'circle_after_punch_px': [round(FREEZE_FOCUS[0] * SIZE[0] + FREEZE_ZOOM * (CIRCLE_XY[0] - FREEZE_FOCUS[0] * SIZE[0])),
                                       round(FREEZE_FOCUS[1] * SIZE[1] + FREEZE_ZOOM * (CIRCLE_XY[1] - FREEZE_FOCUS[1] * SIZE[1]))],
             'note': 'edit only: C5; freeze_focus/circle_xy measured on the rendered S12 last frame (f55 = S12-end.png). '
                     'Step 4 fix pass: 104.5% (not C5\'s 120%) about (500, 165), the most this framing allows with the '
                     'circle (r 46 + 3 px stroke) at y >= 160 and the knob centre at y <= 700; 120% needs a re-framed S12 '
                     '(creator\'s call).'},
        ],
        'how': __doc__.strip(),
        'segments': segs, 'cuts': cuts, 'events': events,
    }
    (EP / 'edit').mkdir(exist_ok=True)
    (EP / 'edit' / 'timeline.json').write_text(json.dumps(doc, indent=1, ensure_ascii=False) + '\n')
    print(f"wrote {EP / 'edit' / 'timeline.json'}: {len(segs)} segments, {total} frames ({rendered} rendered), "
          f"{len(cuts)} cuts, {len(events)} events; all asserts passed")
    for s in segs:
        print(f"  {s['id']:7s} {s['kind']:6s} {s['start']:8.4f}-{s['end']:8.4f}  f{s['frame0']:4d}-{s['frame1']:4d}  "
              f"{s['frames']:4d} fr  {'+'.join(b['beat'] for b in s['beats'])}")
    print('cuts:')
    for c in cuts:
        g = c['gap']
        print(f"  f{c['frame']:4d} {c['t']:8.4f}  {c['from']:6s} -> {c['to']:6s} {c['kind']:7s} {c['beat']} {c['beat_local']:.3f}  "
              f"after {g['after']} (+{g['clear_after_ms']} ms), before {g['before']} (-{g['clear_before_ms']} ms)"
              + (f"  [{c['rule']}]" if 'rule' in c else ''))
    print('events:')
    for s in segs:
        print(f"  {s['id']}: " + ', '.join(f"{e['id']}@{e['local']:.3f}(f{e['local_frame']})" + ('*' if e['edit_only'] else '')
                                           for e in s['events']))


if __name__ == '__main__':
    main()
