#!/usr/bin/env python3
"""Build edit/timeline.json for Part 4 (story v2, "Never Dark"): the picture cut list every later step renders from
(one rendered clip per segment, plus the edit-made black and freeze), every cut with its episode time and frame, and
every SYNC EVENT, i.e. each moment where picture and sound must land together (Brody's flinch and turn, the shadow edge,
the raise and the drop, the jab and the duck, the dim, the punch-in on 'laundry', the flashlight on the TV, the door,
the bell, the wave and the slide, the phones, the window going dark, the head turn, the spring, the bang, the foot past
the edge, the black, the scare peak, the freeze).

    tools/animatic/.venv/bin/python series/dont-open-the-door/ep04/src/timeline.py

Adapted from Part 3's src/timeline.py (the same JSON shape: tools/storyboard/render_timeline.py reads fps, size and
segments[] with id, scene, seg, dur, frames, clip, events[]; edit-made segments carry frozen: true).

Inputs (never hand-edit the output; re-run this after any of them changes):
  ../audio/timing.json        the measured beat starts/ends (story_version 2) and the runtime (80.72 s)
  ../beats.json               each beat's shots, its planned segments (word or time), marks, captions, freeze flag
                              (src/build.py from src/data.py)
  ../audio/word_times.json    measured word starts/ends per line (episode seconds)
  ../storyboard/frames.json   'beat_sheet': per beat, the approved stills on screen and each one's span in the beat
                              ('same_shot' = a later moment of the same take, no cut; 'black_to' = the picture holds full
                              black until then: B16's 1.0 s); 'frames': each still's beat + t

Segments: every appearance of a setup is one segment (a setup used more than once gets ids S01a, S01b, ...; its scene
module receives params.seg 'a'/'b'/'c' and params.segment = the id). A take that runs on across a beat boundary is ONE
segment (S06: from the cut on 'So' in B06 through B07, its 120% punch-in on 'laundry' rendered in 3D inside the take;
S12 is the whole of B11 with the window going dark on 'dark'). kind: 'clip' (rendered by tools/storyboard/animate.js via
tools/storyboard/render_timeline.py into render/clips/<ID>.mp4), 'black' (B16's 1.0 s of true black, made in the edit)
or 'freeze' (B18: the S15 clip's LAST frame held to the end, made in the edit). Edit-made segments carry frozen: true,
so render_timeline.py skips them; their frames still count. The episode is ceil(80.72 * 30) = 2422 frames (80.733 s):
the freeze absorbs the extra 0.013 s and the mix is padded with 13 ms of silence. Frame math (frame-exact, no gaps, no
overlaps, asserted): frame0 = round(start*30), frame1 = round(end*30), frames = frame1 - frame0; local time of frame i =
i/30, measured from the segment's FIRST FRAME (frame0/30, which can sit up to half a frame off the beat time). An
animator's episode time is epT = frame0/30 + local t (dryerAngleAt(epT) is driven from it, so the running drum is
continuous across cuts). Each segment lists 'beats': the beat-local time of its local 0 ('beat_t0': beat_t = local +
beat_t0) for every beat it covers, so a module that times itself in beat seconds (setupStateP4 / p4State(beat, t),
lib/ep04-set.js) converts exactly; 'stills': the approved frames it must pass through (local time and frame); 'params':
what its module needs from the edit (segment, seg, plus the frame-1 match, the punch-in, the dryer, the approved
re-stages); 'monster': where the monster is and what it does in it (nothing: it is frozen and lit wherever it is seen).

Cuts: an in-beat cut comes from the beat_sheet span (B16's black at 4.18 s is beats.json's), except where CUT_RULES puts
it on a spoken word: the cut 'on' a word sits on the last frame boundary at or before the word's measured onset, so the
new picture leads the word by < 1 frame and no cut frame lands inside a measured word (asserted). The beat_sheet must
agree with the result within half a frame (asserted), so the storyboard docs match this file. 'near_cut_lines' (THE
CREATOR'S RULE): every voice line that ends less than 0.1 s before the next cut, whole episode.

Events: (id, anchor, picture, sound). Anchors: (beat, seconds) = beat start + seconds, snapped to its frame (t is that
frame's time, so the sound lands on the picture's frame); (beat, 'word') = that word's measured onset; (beat, 'word',
+s) = onset + s; (beat, 'word', 'end', +s) = the word's measured end + s; ('@', SEG, n) = frame n of segment SEG. A
picture text starting with '(edit only)' is an overlay, clock, stamp, strip, circle, caption, flash, black or freeze made
in the edit: nobody animates it (edit_only: true). The sound step places its effects at the SAME event times, so picture
and sound stay in sync by construction. 'plan' notes where the step-3 state (lib/ep04-set.js), a still or a doc timed
the moment differently: this file (the locked script + the measured audio) wins. 'disagreements' lists every such
conflict found while building it.
"""
import json
import math
from pathlib import Path

HERE = Path(__file__).resolve().parent
EP = HERE.parent
FPS = 30
SIZE = (1080, 1920)
EPISODE_FRAMES = 2422  # ceil(80.72 * 30): asserted below
STORY_VERSION = 2

# In-beat cuts placed on a word, keyed (beat, still file, variant): 'before' = the last frame boundary at or before the
# word's measured onset (the cut 'on' that word).
CUT_RULES = {
    ('B03', 'S02-b03.png', None): ('before', 'His'),
    ('B05', 'S05.png', None): ('before', 'Then'),
    ('B06', 'S06.png', None): ('before', 'So'),
    ('B08', 'S07.png', None): ('before', 'One'),
    ('B09', 'S09.png', None): ('before', 'Bro.'),
    ('B10', 'S11.png', None): ('before', 'Last'),
    ('B13', 'S14.png', None): ('before', 'If'),
    ('B14', 'S14-b14.png', None): ('before', 'It'),
    ('B15', 'S11-b15.png', None): ('before', "That's"),
}
# The segment order the locked script gives (asserted).
EXPECTED = ['S01a', 'S02a', 'S03a', 'S02b', 'S04', 'S03b', 'S05a', 'S01b', 'S06', 'S05b', 'S07', 'S08a', 'S09a', 'S10',
            'S11a', 'S12', 'S13', 'S09b', 'S14a', 'S11b', 'S14b', 'S08b', 'S11c', 'S08c', 'BLACK', 'S15', 'FREEZE']

# FRAME 1: Part 4's frame 0 continues Part 3's last picture frame. Part 3's final (ep03/final/dont-open-the-door-ep03.mp4,
# 2601 frames) ends on its FREEZE: S19c's last frame (render/clips/S19c.mp4 local f99 = episode f2452) under the edit's C5
# punch-in (ep03/edit/tracks.json freeze.punch: zoom 1.13 about the fixed point (993.9, 1276.0), eased in over 8 frames
# and held to f2600). Measured (this step, the scratch registration): Part 3's final f2600 against S19c f99, a search over
# zoom 1.08-1.18 and the fixed point +-55 px (normalised cross-correlation of the luminance above the end card, the clock
# and the circle masked): best 1.13 / (994, 1278), NCC 0.9587 (1.13 / (993.9, 1276.0): 0.9587; uncropped 0.3083); Part
# 4's approved S01.png (the same S19 wide rebuilt) under the same crop: NCC 0.9561 (uncropped 0.3017). In 3D the crop is
# EXACT as a view offset of S01's camera (the same position, target and fov; no other lens reproduces a 2D crop):
MATCH_P3 = {'zoom': 1.13, 'fix': [993.9, 1276.0], 'punch_frames': 8,
            'source': "Part 3 FREEZE = S19c local f99 (episode f2452), ep03/edit/tracks.json freeze.punch, ep03/src/edit.py Edit.view",
            'measured': {'final_frame': 2600, 'best': {'zoom': 1.13, 'fix': [994.0, 1278.0], 'ncc': 0.9587},
                         'at_edit_numbers': {'ncc': 0.9587}, 'uncropped': {'ncc': 0.3083},
                         's01_png_under_crop': {'ncc': 0.9561}, 's01_png_uncropped': {'ncc': 0.3017},
                         'method': "luminance NCC at 270x480, y < 700 (above the end card), the clock box and the red circle "
                                   "masked; grid zoom 1.08-1.18 step 0.01, fixed point x 940-1040, y 1220-1330 step 10, then "
                                   "+-0.01 / +-10 px refined"}}
S19_WIDE = {'pos': [-7.5, 6.1, 9.8], 'target': [5.0, 3.2, 6.7], 'fov': 50}   # scenes/ep03/S19.js CAMERA = ep04 S01.js CAMERA


def view_offset(zoom, fix, W=1080, H=1920):
    """The source window (x, y, w, h) Part 3's edit showed (ep03 edit.py Edit.view at full zoom): x = fx - fx / zoom."""
    return [round(fix[0] - fix[0] / zoom, 3), round(fix[1] - fix[1] / zoom, 3), round(W / zoom, 3), round(H / zoom, 3)]


# The approved re-stages for this step (the creator approved the look after being told: "I rebuild S09 as a wider shot of
# Brody on the white floor with no shadow, and raise the S14 camera"). The animators re-render these stills INTO
# storyboard/ under the same names and update their frames.json 'what'.
RESTAGE = {
    'A': {'segments': ['S09a', 'S09b'], 'stills': ['S09.png', 'S09-end.png', 'S09-b13.png'],
          'brief': "S09 WIDER: B09 from 'Bro.': Brody whole, head to feet, standing on the white tile with clean bright floor "
                   "all around him (lens about hip height, tilted down a little; enough floor round his feet that a viewer "
                   "sees there is no shadow anywhere); he looks down at his feet, waves his wristband (RIGHT) hand low over "
                   "the floor, then lifts his GREEN (left) slide off the tile; nothing dark under him at any moment; his grin "
                   "readable at phone size; his face out of the caption band (y 1150-1270) and the side columns (x < 60, "
                   "x > 960). Reference the creator has seen: storyboard/REF-floor-no-shadow.png. B13 (S09b, to the cut on "
                   "'If'): the same idea for Milo: his whole figure (or at least knees to feet with lots of floor) on the "
                   "white floor in his white socks, the clean floor around and under his feet the main subject; his black "
                   "joggers must not fill the frame. Same set, same shadowless light."},
    'B': {'segments': ['S14a', 'S14b'], 'stills': ['S14.png', 'S14-end.png', 'S14-b14.png'],
          'brief': "S14 RAISED: the lens at about his shoulder height, three-quarter front, looking slightly up, so his FACE "
                   "(eyes, brows, mouth) reads at phone size and the glowing ceiling panels fill the frame above and behind "
                   "his head; his head tilted up so the eyeline clearly goes to the panels. Keep the matte black hair "
                   "(luminance < 70), the slow push-in, and in B14 the head tick toward another panel (S14-b14)."},
}

# Where the monster is, per setup. Frozen + lit in every frame it appears in (B01-B08): the SAME pose every frame,
# makeFrozenGuest(scene) = Part 3's freeze (ep03-guest-pose.js guestAtBrodyDoor at FREEZE_EPT). Never pose it from Part
# 4's episode time: poseGuest(guest, epT) indexes PART 3's frame table (epT 5 s there is Milo's doorway mid-curl).
MONSTER = {
    'S01': ('on screen', "whole, stooped in Brody's doorway, fingers over his beanie (B01: beam-held; B06: beam-dim, raised, alone)"),
    'S02': ('on screen', "its three lit fingers and the blazer cuff over the pale wall (beam-held B02; beam-raised to SHADOW_P4.closeCheat B03)"),
    'S03': ('not in frame', "behind the lens (S03 does not build it)"),
    'S04': ('on screen', "torso, raised arm, hand and peephole head, side-on, Brody under its hand (beam-raised, closeCheat)"),
    'S05': ('on screen', "whole and small far right in Brody's doorway (B05: beam-dim raised; B08: beam-propped from the TV top)"),
    'S06': ('not in frame', "the window lens is in front of all of it (S06 does not build it)"),
    'S07': ('in the scene, 0 px on screen', "built where it is (far end of the apartment), hidden by Milo's closet door (S07 maskCounter: 0 px); nothing of it on screen from the cut on 'One'"),
}
LAUNDROMAT = ('S08', 'S09', 'S10', 'S11', 'S12', 'S13', 'S14', 'S15')

# The running dryer (RUNNING_DRYER, the top dryer of the back stack; q14 'tumble'): which approved lenses see its drum.
# Measured this step (scratch dryer_probe.mjs: 75 samples of the drum per still, frustum + first ray hit from the lens).
DRYER_SEEN = {
    'S08': 'not in frame (all five S08 stills: 0/75 in frame)',
    'S09': 'in frame but hidden (S09/S09-end: 20/75 in the frustum, 0 first hits; S09-b13: 0/75); RE-STAGE A widens the lens: re-check',
    'S10': 'not in frame (0/75)',
    'S11': 'SEEN behind them (S11 x 410-685 y 460-601; S11-end 397-666 / 479-619; S11-b14 401-660 / 485-643; S11-b15 469-689 / 429-705, at 1080x1920)',
    'S12': 'not in frame (0/75)',
    'S13': 'not in frame (0/75: the back stack is under and behind the high lens)',
    'S14': 'not in frame (0/75); RE-STAGE B raises the lens: re-check',
    'S15': 'SEEN, small, through the glass front (S15 x 214-246 y 69-176; S15-end 216-245 / 37-172: in the top overlay zone); it is the FREEZE frame too',
}

# ---------------------------------------------------------------------------------------------------- the sync events
EVENTS = [
    # ---------------------------------------------------------------- B01 (S01a): Part 3's freeze, continued
    ('frame1', ('@', 'S01a', 0),
     "frame 0 = Part 3's last picture frame (S19c f99 under Part 3's 1.13x freeze punch-in), rebuilt in 3D: S01's camera "
     "(Part 3's S19 wide) with the view offset in params.match_part3, held for all of S01a. Brody front-on in the warm beam "
     "from Milo off frame left, hands over his mouth, right elbow tucked; behind him, stooped in his doorway, it stands whole "
     "and frozen (makeFrozenGuest: Part 3's freeze pose), fingers an inch over his beanie (Part 3's ~11 px gap at phone "
     "size: the documented frame-1 exemption, OUTLINE.md Monster section); S01.png = turnK 0",
     "the thin buzz of the old flashlight bulb from frame 0 (A3: frame 1's sound; no sub-bass under the line); on the loop "
     "it follows B18's 'Brody.' as a hard cut"),
    ('flinch', ('B01', 0.0),
     "Brody flinches down and away as he starts to turn (CREEP_P4: dip 0 -> -0.15, lean 0 -> -0.16, EASE.out over 0.3 s, "
     "the waist twist turnK 0 -> 0.35 eased over the beat, feet planted): the gap under its fingertips opens",
     "the scuff of Brody's slide as he turns (starting on the flinch)"),
    ('gap-open', ('B01', 0.30),
     "the flinch is reached: its fingertips >= 60 px over his beanie at 1080 wide (>= 20 px at phone size; x1.13 on screen "
     "under the frame-1 view offset), and it stays open for the rest of the episode; the top of his head shadow has dropped "
     "away from its lit fingers (S01-end: 94 px under them)",
     '(none)'),
    ('turning', ('B01', 'turning'),
     "his head and shoulders keep turning slowly toward his door (the head leads; grin decal unchanged); nothing of it moves",
     '(voice) NARRATOR'),
    # ---------------------------------------------------------------- B02 (S02a)
    ('cut-close', ('@', 'S02a', 0),
     "the cut to S02, the close (S19's close position, 28 deg): its lit gray fingers over the pale wall, the top edge of "
     "Brody's head shadow well under them (169 px under the nearest lit fingertip at 1080; S02.png)",
     'the bulb buzz carries over the cut'),
    ('labels-in', ('B02', 0.0),
     "(edit only) the top label 'DON'T OPEN THE DOOR - PART 4' and the corner tally 'RULES BROKEN: 3' fade in on the cut "
     "and stay to the freeze; the corner clock '5:59 PM' (on since frame 0)",
     '(none)'),
    ('shadow-creep', ('B02', 0.0),
     "THE CREEP (Brody's own move): he straightens out of the flinch and leans back into the turn (turnK 0.35 -> 0.7, "
     "CREEP_P4 dip -0.15 -> -0.09, lean -0.16 -> -0.02, EASE.inOut over the beat): the top edge of his shadow climbs the "
     "wall toward its fingers, 169 px -> 61 px under them, NEVER onto them; its forearm casts no shadow in this lens "
     "(excludeFromShadow); nothing of it moves",
     'the bulb buzz; a slow scuff of his slide'),
    ('nearest', ('B02', 'moves.'),
     "'it moves.' lands on stillness: the edge at its nearest (S02-end, 61 px), its fingers lit and still; held to the cut",
     '(voice) NARRATOR'),
    # ---------------------------------------------------------------- B03 (S03a, then S02b on 'His')
    ('cut-milo', ('@', 'S03a', 0),
     "hard cut to S03: Milo behind the old flashlight at chest height (Part 3's S20, widened), the warm flare toward the "
     "lens (S03.png, bulb = BULB_HELD)",
     '(the bulb buzz)'),
    ('raise', ('B03', 0.30),
     "Milo goes up on his toes and lifts the flashlight over his head in his left hand, arm locked straight, right fist to "
     "his chest (S03's rig limit): raiseK 0 -> 1 from here to 'hand' (EASE.inOut, the state's raise [0.3, 'hand']), the "
     "flare climbing with it; the beam never leaves its fingers; S03-end (raiseK ~0.64) is S03a's last frame",
     "Milo's socks squeak on the boards as he pushes up onto his toes; the bulb buzz rises with the light"),
    ('cut-his', ('@', 'S02b', 0),
     "the cut on 'His' (the frame boundary before the onset) back to the close (S02's lens): the raise continues off "
     "screen (beam-raised to SHADOW_P4.closeCheat, raiseK from the state), so the top edge of Brody's shadow slides DOWN the "
     "wall away from its fingers, which stay lit; Brody's turn eases on (turnK 0.7 -> 0.8)",
     '(voice) NARRATOR'),
    ('shadow-below', ('B03', 'hand.'),
     "raiseK 1 on 'hand': the edge sits a hand's width below its fingers (~114 px at 1080; S02-b03 at B03 4.85, held to "
     "the cut); the fingers lit; nothing of it moves",
     '(voice) NARRATOR; the pulse eases on hand (music)'),
    # ---------------------------------------------------------------- B04 (S04)
    ('side-on', ('@', 'S04', 0),
     "S04 side-on in the raised beam: THE END OF BRODY'S TURN in the 0.5 s lead: he comes round to face it under its frozen "
     "arm and hand (BRODY_S04, yaw PI; his head >= 0.6 clear of its arm in 3D, >= 20 px at phone size every frame), his "
     "shadow low on the wall below its fingers",
     "Brody's slide scuff as the turn ends"),
    ('look-up', ('B04', 'Bro.'),
     "the look up lands on 'Bro.': his head tipped way back, looking up and up at it (anticipation from ~0.2 s before); "
     "it doesn't move",
     "(voice) BRODY under its frozen hand, side-on, pan -0.2, dry and close; no comic sound (it's in frame)"),
    ('thumb-jab', ('B04', 'room.'),
     "the jab's apex on 'room' (S04.png): his right (wristband) arm jabs down and forward at his doorway, between its feet "
     "(JAB_S04: every jab at chest height crosses its arm on screen); offended; ~0.2 s of anticipation before the word",
     '(voice) BRODY'),
    ('duck', ('B04', 'room.', 'end', 0.0),
     "the duck, in the 0.5 s tail: he leans the whole body out to his left (toward the living room) about the hips with a "
     "step along the wall (DUCK_S04), head down, eyes up on it, never touching it (S04-end at 2.53); it doesn't move",
     "Brody's slide scuff on the duck step"),
    # ---------------------------------------------------------------- B05 (S03b, then S05a on 'Then')
    ('cut-raised', ('@', 'S03b', 0),
     "S03 again (the same lens): the flashlight held up over Milo's head, the bulb above his hair, a cold rim on his arms "
     "(S03-raised, raiseK 1); the beam not yet dimmed",
     '(the bulb buzz)'),
    ('dim', ('B05', 0.30),
     "the remote's batteries sag: the flare yellows and dims a touch, then steadies, weaker (dimK 0 -> 1, EASE.out over "
     "0.3-1.3 s; BEAM_DIM); the beam stays on its fingers (off screen)",
     "the bulb's buzz sags in pitch as it dims (0.3-1.3 s), then holds lower"),
    ('flat-look', ('B05', 'maybe.'),
     "Milo gives the flashlight one flat look (deadpan decal, head tipped up to it) on 'maybe', held to the cut (S03-b05: "
     "S03b's last frame)",
     '(voice) NARRATOR'),
    ('cut-then', ('@', 'S05a', 0),
     "the cut on 'Then' to S05, wide from the kitchen side (S05.png): Brody by the couch, his right (wristband) arm up and "
     "out, thumb at the front door, head turned back to Milo; far right, it stands stooped in Brody's doorway, whole and "
     "frozen in the raised, yellowed beam; the TV at frame left (the plant for B08)",
     "(voice) BRODY by the couch, frame left of S05, pan -0.2"),
    ('thumb-pump', ('B05', 'leave.'),
     "a small thumb pump toward the front door on 'leave' (the stressed word; the arm is already out on the cut); it "
     "doesn't move",
     '(voice) BRODY'),
    # ---------------------------------------------------------------- B06 (S01b, then S06 on 'So')
    ('alone', ('@', 'S01b', 0),
     "S01 again, the APPROVED S01 framing (S19 wide, no view offset): it alone in Brody's doorway in the dimmed, raised beam, "
     "whole and frozen, still reaching into the empty air where Brody stood (S01-b06); nothing moves (Milo's beam is rock "
     "steady: no tremble on the light)",
     'the bulb buzz, low'),
    ('cut-so', ('@', 'S06', 0),
     "the cut on 'So' to S06: the bare living-room window from inside, the black street, no streetlight; across it the "
     "laundromat's small, wide white glow at street level (S06.png)",
     "on the cut, a faint far-off fluorescent hum from across the street"),
    # ---------------------------------------------------------------- B07 (S06 carries on: no cut at the beat)
    ('carries-on', ('B07', 0.0),
     "S06 carries on (one take, no cut at the beat): the far white glow under 'The laundromat across the street never goes "
     "dark.'; nothing moves",
     '(voice) NARRATOR; the far fluorescent hum'),
    ('step-in', ('B07', "I'll"),
     "on 'I'll' Brody steps in at frame left with the plain plastic basket heaped with clothes on his left hip, his back to "
     "us, and looks out at the glow, chin up (S06-b07 at B07 3.45; he is in frame from this frame: the step starts a few "
     "frames before, off frame)",
     "a plastic basket creak on his entrance; (voice) BRODY stepping in at frame left, pan -0.2"),
    ('punch-laundry', ('B07', 'laundry.'),
     "THE SNAP PUNCH-IN to 120% on 'laundry', rendered in 3D inside the take (not a cut, not an edit crop): on this frame "
     "the camera jumps to S06.js PUNCH (setViewOffset zoom 1.2 about (700, 600) at 1080x1920, the same lens), in one frame, "
     "no ease; then Brody turns back toward the room (Milo, off frame) on the line, the body leading and the head the rest, "
     "chin up, the grin (S06-end at B07 4.2), held to the cut",
     '(voice) BRODY'),
    ('boop', ('B07', 'laundry.', 'end', 0.03),
     '(nothing new: the punch holds)',
     "a tiny comic 'boop' just after 'laundry' (it isn't in frame)"),
    # ---------------------------------------------------------------- B08 (S05b, then S07 on 'One')
    ('cut-tv', ('@', 'S05b', 0),
     "S05 again with its B08 lens (CAMERA_B08: the same position, fov 74): Milo at the TV's near end holding the flashlight "
     "over the TV top in both hands, aimed at it; far right it stands frozen in the beam; Brody out of frame by the hall "
     "mouth (two characters in shot: Milo and it)",
     '(the bulb buzz)'),
    ('prop', ('B08', 0.30),
     "Milo lowers the flashlight onto the TV top with both hands, slowly, never letting the beam leave it (propK 0 -> 1, "
     "EASE.inOut over 0.3-1.6 s; the light 'beam-propped' from beamFromProp(propK); S05-b08 at 0.95 = propK 0.5)",
     '(none)'),
    ('prop-down', ('B08', 1.60),
     "the flashlight stands on the TV by itself, aimed at its doorway, the beam on it head to feet (coneCovers; nothing "
     "between them); a faint warm haze cone from its lens to the doorway",
     "the flashlight's base clicks down on the TV top"),
    ('back-off', ('B08', 1.70),
     "Milo backs away one step at a time, hands down, eyes on it, to between the coffee table and the couch (MILO_TV.end; "
     "S05-end = S05b's last frame, the last frame with it on screen)",
     "his socks on the boards, one soft step at a time (each foot contact on its frame)"),
    ('pack', ('B08', 'gone.', 'end', 0.15),
     "(none: off frame: Brody packing by the hall mouth)",
     "off frame, phones and cables clatter into the basket (in the gap after 'gone.', before 'Twenty')"),
    ('cut-one', ('@', 'S07', 0),
     "the cut on 'One' to S07: the front door from the dark building corridor, knees up (the doormat never in frame): the "
     "door already standing open inward (S07's OPEN_K cheat), the boys backing out into the black, Brody out with the "
     "basket grinning back over his shoulder, Milo last in the doorway, eyes on the apartment; the living room glows warm "
     "down the hall (S07.png at 'One' + 0.06). Nothing of it on screen from this frame to the end",
     "the front door's latch (it has just been opened) on the cut"),
    ('clock-602', ('@', 'S07', 0),
     "(edit only) the corner clock flips '5:59 PM' -> '6:02 PM' on the cut",
     '(none)'),
    ('door-shut', ('B08', 5.03),
     "in the 0.6 s tail Milo pulls the door shut by its corridor-side knob (frontDoorOpen -> 0, EASE.inOut, 5.03-5.58 s): "
     "the leaf comes between them and the glow (S07-end at 5.33: half shut); shut on S07's last frame",
     "a soft, careful shut (no slam), the latch clicking home on S07's last frame"),
    # ---------------------------------------------------------------- B09 (S08a, then S09a on 'Bro.')
    ('door-open', ('@', 'S08a', 0),
     "S08, the laundromat's glass door from inside, low three-quarter: in the 0.6 s lead the door swings OPEN, OUTWARD "
     "(the bible lock: push bar inside, it opens out; laundromatDoorOpen 0 -> 1.15 rad, EASE.out over 0.6 s) and the boys "
     "step in out of the black into the flat white light, Milo first over the threshold, Brody behind on the lit strip with "
     "the basket on his hip (S08.png at 0.42)",
     "the small brass bell rings on the door (B09 0.05 s); the pulse stops on the bell (music); from here the running "
     "dryer's steady tumble (Part 4's signature sound) to the black in B16"),
    ('clock-603', ('B09', 0.05),
     "(edit only) the corner clock flips to '6:03 PM' on the bell",
     '(none)'),
    ('shoulders-drop', ('B09', 'corner.'),
     "just inside, Milo lets his shoulders drop for the first time on 'corner' (the relief); Brody steps in behind him with "
     "the basket; the door stands open on the black street behind them (S08-end at 2.2)",
     '(voice) NARRATOR'),
    ('cut-bro', ('@', 'S09a', 0),
     "the cut on 'Bro.' (exactly on the onset, 34.300 s) to S09 RE-STAGED (re-stage A): Brody whole, head to feet, standing "
     "on the white tile with clean bright floor all round him; the basket set down beside him (beats.json: he sets it down)",
     "(voice) BRODY at the white floor, pan -0.2"),
    ('look-down', ('B09', 'Bro.'),
     "he looks down at his feet on 'Bro.' (head down, grin readable at phone size)",
     '(voice) BRODY'),
    ('wave', ('B09', 'Bro.', 'end', 0.0),
     "he waves his wristband (RIGHT) hand low over the floor, palm down (from the end of 'Bro.' through \"Where's\"): no "
     "shadow under it anywhere (S09.png's beat, re-staged)",
     '(none)'),
    ('slide-lift', ('B09', 'shadow?'),
     "the apex on 'shadow': he lifts his GREEN (left) slide off the tile and looks under it: nothing dark under him at any "
     "moment; held to the cut (S09-end at 4.2)",
     '(voice) BRODY'),
    ('bloop', ('B09', 'shadow?', 'end', 0.03),
     '(nothing new: the slide stays up)',
     "a small comic 'bloop' just after 'shadow'"),
    # ---------------------------------------------------------------- B10 (S10, then S11a on 'Last')
    ('clock-spin', ('@', 'S10', 0),
     "(edit only) the corner clock spins '6:03 PM' -> '6:19 PM' in the lead (B10 0.0-0.4 s), landing on the frame the "
     "screens light",
     "a clock-spin whirr in the lead, stopping dead at 0.4 s"),
    ('charging', ('@', 'S10', 0),
     "S10: close on the wall outlet at the folding table's end, at table height: the two plain black phones charging, "
     "screens dark (S10.png); nothing moves",
     '(the panels\' hum, the dryer)'),
    ('screen-1', ('B10', 0.40),
     "Brody's phone (index 0, left) lights up: a plain lock screen, a soft blue gradient and a plain battery shape filling "
     "(no digits, no text, no logo)",
     'a phone buzz (Brody\'s)'),
    ('screen-2', ('B10', 0.4667),
     "Milo's phone (index 1) lights up 2 frames later (S10-b10 at 0.75: both lit)",
     "a second phone buzz (Milo's), before 'Your'"),
    ('notification', ('B10', 'Your'),
     "(edit only) the notification builds word by word over Brody's screen in sync with his voice: 'Your nuggets were "
     "delivered.', stamped '5:21 AM' (plain, no app name or logo; OPEN_P4.q15): his caption (A8), drawn in step 5 on the "
     "screen's own pixels; the 3D screen shows only a plain light card",
     "(voice) BRODY (off frame left, pan -0.2)"),
    ('ding', ('B10', 'delivered.', 'end', 0.05),
     '(nothing new)',
     "a soft notification 'ding' just after 'delivered'"),
    ('take-phone', ('B10', 'delivered.', 'end', 0.0),
     "Brody's wristband hand comes in from frame left and lifts his phone off the table, still plugged in, the card turned "
     "to the lens (S10-end at 1.9 = just before the cut)",
     '(none)'),
    ('cut-last', ('@', 'S11a', 0),
     "the cut on 'Last' to S11, the folding-table two-shot: Brody cross-legged on the table, his phone up by his grin in his "
     "RIGHT (wristband) hand, delighted; Milo in the plastic chair just looking at him; the running dryer tumbling behind "
     "(S11.png at 'Last' + 0.3)",
     '(voice) NARRATOR'),
    ('tap-1', ('B10', 'Forty'),
     "Brody thumbs the screen hard: tap 1 on 'Forty' (the thumb's contact frame)",
     "a thumb tap on the glass; (voice) BRODY, pan -0.2"),
    ('tap-2', ('B10', 'more.'),
     "tap 2 on 'more.'",
     'a second thumb tap'),
    ('point', ('B10', 'here.'),
     "the apex on 'here': he points straight down at the tabletop with his LEFT hand, the arm swung out from his side, the "
     "phone still in his right (S11-end at 'here' + 0.2); Milo just looks at him",
     '(voice) BRODY'),
    ('chime', ('B10', 'here.', 'end', 0.03),
     '(nothing new: the point holds)',
     "a tiny 'order placed' chime just after 'here'"),
    # ---------------------------------------------------------------- B11 (S12)
    ('clock-621', ('@', 'S12', 0),
     "(edit only) the corner clock flips '6:19 PM' -> '6:21 PM' at the beat's start",
     '(none)'),
    ('window-view', ('@', 'S12', 0),
     "S12, through the laundromat's front window over Milo's palm flat on the glass (only his shoulder and hand at frame "
     "edge, very still), locked off: across the black street the building's dark front, their one bare window glowing "
     "faintly yellow (the propped flashlight; S12.png)",
     "only the panels' hum and the dryer behind him; no sound at all from across the street"),
    ('window-dark', ('B11', 'dark.'),
     "on 'dark' their window goes black: ONE change on one frame, no flicker, no fade (aptWindow 'lit' -> 'dark'; not a "
     "camera cut); 'It's free.' over the dark building (S12-end)",
     "(voice) NARRATOR; no click, no sound from across the street; the bright room tone drops out on 'dark' (music)"),
    ('free', ('B11', "It's"),
     "'It's free.' over the dark building; nothing moves",
     '(voice) NARRATOR; a very low pulse starts (music)'),
    # ---------------------------------------------------------------- B12 (S13)
    ('wait', ('@', 'S13', 0),
     "S13, the high wide from the back corner (S13.png): the white floor, the lit open drums, the table, Milo standing in "
     "the middle of the floor watching the door, Brody on the table at its outlet end thumbing his phone, the glass door and "
     "the black street at frame top. The 1.0 s lead is the wait: nothing happens anywhere. A slow push-in over the whole "
     "shot (CAMERA -> CAMERA.end, eased; S13-end at 4.0)",
     "the panels' hum, the dryer's tumble; nothing from outside"),
    ('milo-turns', ('B12', 'Nothing'),
     "Milo turns slowly on the spot toward the door (yaw 0.35 -> 0.05 over the push, the state's k), watching the door and "
     "the black street; Brody thumbs his phone, oblivious; nothing comes",
     '(voice) NARRATOR'),
    ('sock-squeak', ('B12', 'comes.', 'end', 0.2),
     "(Milo's turn: the pivot foot)",
     "one slow sock squeak on the tile (beats.json: 'sneaker'; the bible: white socks, no shoes), in the gap before 'In'"),
    # ---------------------------------------------------------------- B13 (S09b, then S14a on 'If')
    ('socks', ('@', 'S09b', 0),
     "S09 RE-STAGED for Milo (re-stage A): his whole figure (or at least knees to feet with lots of floor) on the white "
     "floor in his white socks, the clean floor around and under his feet the main subject, the joggers never filling the "
     "frame; no shadow anywhere (S09-b13's beat)",
     "(the hum)"),
    ('looks-down', ('B13', 'Not'),
     "Milo looks down at his own feet on 'Not' (head down if his head is in frame)",
     '(voice) NARRATOR'),
    ('chin-lift', ('B13', 'shadow.', 'end', 0.0),
     "after 'shadow.' he slowly lifts his chin toward the ceiling; the lift carries over the cut on 'If' (a cut on the "
     "action) and ends in S14a by S14.png's moment ('If' + 0.25)",
     '(none)'),
    ('cut-if', ('@', 'S14a', 0),
     "the cut on 'If' to S14 RE-STAGED (re-stage B): the lens at his shoulder height, three-quarter front, looking slightly "
     "up: his face reads (eyes, brows, mouth), his head tilted up, the eyeline to the glowing ceiling panels that fill the "
     "frame above and behind him; matte black hair; a slow push-in over the shot (S14.png -> S14-end)",
     '(voice) NARRATOR'),
    ('very-still', ('B13', 'If', 0.25),
     "chin up, eyes on the panels: he holds very still (breathing only) through 'it never moves again.'",
     '(voice) NARRATOR'),
    ('idea-note', ('B13', 'again.'),
     "(nothing new: he holds)",
     "the low pulse's one rising note under 'again' (the idea; music)"),
    # ---------------------------------------------------------------- B14 (S11b, then S14b on 'It')
    ('table-again', ('@', 'S11b', 0),
     "S11 again (the same lens as S11a): Milo in the chair, working it out; Brody on the table, head down, happily thumbing "
     "his phone; the small gray breaker box on the back wall beside the outlet (present, never pointed at, never centred)",
     '(the hum, the dryer)'),
    ('head-turn', ('B14', 'Brody', -0.6),
     "Milo's slow head turn to Brody starts (1.1-1.45 s, sine ease, ~3 deg overshoot): it passes its midpoint on 'Brody' "
     "(the mark) and lands on 'bait.' (S11-b14 at 'Brody' + 0.6: turned to Brody, a hand at his chin); Brody doesn't look up",
     '(voice) NARRATOR'),
    ('turned', ('B14', 'bait.'),
     "the head turn lands: Milo looking at Brody, a hand at his chin; held to the cut",
     '(voice) NARRATOR'),
    ('cut-it', ('@', 'S14b', 0),
     "the cut on 'It' to S14 again (re-stage B): Milo's eyes back up on the panels; the slow push-in again from its start "
     "(S14-b14 at k 0.3)",
     '(voice) NARRATOR'),
    ('panel-tick', ('B14', 'close.'),
     "the head tick toward another panel lands on 'close' (S14-b14 at 'It' + 0.6 shows the ticked look): eyes panel to "
     "panel, as if counting them; a second small tick on 'lights' is the animator's option; nothing in the room changes",
     '(voice) NARRATOR'),
    ('lights-back', ('B14', 'back.'),
     "(nothing new: he holds on the panels)",
     "the rising note resolves on 'back' (music)"),
    # ---------------------------------------------------------------- B15 (S08b, then S11c on "That's")
    ('clock-622', ('@', 'S08b', 0),
     "(edit only) the corner clock flips to '6:22 PM' at the beat's start",
     '(none)'),
    ('empty-strip', ('@', 'S08b', 0),
     "S08 again (S08a's lens): the empty lit strip of sidewalk, the glass door shut, the black street past the clean edge; "
     "NOBODY there, nothing in the dark, ever (S08-b15 at 1.6). The 0.5 s lead is a still beat. Nothing moves (a slow creep "
     "100% -> ~108% toward the edge is allowed by C2 for this 4.1 s tension shot; S08-b15's framing at 1.6 s)",
     "the pulse cuts at the beat's start (music); the dryer keeps tumbling under the voice (q14, sound only: it is not in "
     "this frame); the panels' hum stays"),
    ('voice-dark', ('B15', 'SnackSprint.'),
     "the voice comes from the dark beyond the glass door: nothing on screen changes, nobody is ever seen out there",
     "(voice) GUEST-DRIVER through the glass door with the light wall muffle, panned to the door"),
    ('cut-thats', ('@', 'S11c', 0),
     "the cut on \"That's\" to S11 with its B15 lens (CAMERA_B15: wider, pitched down): Brody springs up off the table, "
     "both arms high (a startle-fast rise: the apex within ~6 frames, S11-b15 at \"That's\" + 0.35), his phone left on the "
     "table, still plugged in, the cable to the outlet in frame (no light goes out of the door with him); both phones above "
     "the caption band",
     "(voice) BRODY springing up, pan -0.2; the folding table's feet skid on the tile as he springs off it (beats.json: "
     "'Brody's chair scrapes': he sits on the table)"),
    ('milo-snaps', ('B15', "That's", 0.1),
     "Milo's head snaps toward the door (frame right, the lens side) within ~4 frames; Brody is off the table before 'nuggets!' "
     "ends and heading for the door",
     '(none)'),
    # ---------------------------------------------------------------- B16 (S08c, then BLACK at 4.18 s)
    ('bang-open', ('@', 'S08c', 0),
     "S08 again: Brody hits the push bar with both hands and the glass door bangs OPEN, outward (laundromatDoorOpen 0 -> "
     "1.15 rad, EASE.out over 0.35 s); he is out on the lit strip, his back to us, walking toward the edge and the black "
     "street, hands empty, waving at the dark",
     "the push bar's clack on frame 0; the bell at 0.05 s; then Brody's slides slapping the sidewalk, each foot contact on "
     "its frame (the animator lists them)"),
    ('rule6-strip', ('B16', 0.0),
     "(edit only) the rule 6 strip '6. NO DELIVERIES AFTER MIDNIGHT. IT LEARNS THE DRIVER'S VOICE.' slides in as Brody hits "
     "the push bar and stays to the black; a red marker circle draws round the '6' over 0.4 s from the strip's arrival",
     'a paper rustle as the strip lands'),
    ('arm-in', ('B16', 'walk'),
     "on 'walk' Milo's arm and sleeve shoot into frame from the left for the door, one second too late, as the door swings "
     "back toward shut (the state: open x (1 - 0.7 x EASE.inOut over 'walk' -0.2 .. +0.6)); S08-b16 at 'walk' + 0.25",
     "(voice) NARRATOR; Milo's sleeve whips (a cloth swish)"),
    ('foot-past-edge', ('B16', 4.1467),
     "S08c's LAST frame (S08-b16-end, B16 4.15): Brody's front foot (his LEFT, the GREEN slide) half its length past the "
     "light's clean edge, into the black, seen through the swinging door's glass. On the next frame: the hard cut to black",
     "his last slide slap lands on this frame"),
    ('black', ('@', 'BLACK', 0),
     "(edit only) ONE hard cut to true black for 1.0 s (30 frames, RGB 0, no flicker, intra-coded); the take is never shown; "
     "no captions in the black; the rule 6 strip goes off on the cut",
     "every sound cut dead on this frame, even the panels' hum and the dryer: 1.0 s of total digital silence"),
    # ---------------------------------------------------------------- B17 (S15)
    ('scare-peak', ('@', 'S15', 0),
     "frame 1 of B17, the scare peak: S15, low on the sidewalk outside the laundromat along the light's edge: the glass door "
     "at frame left still swinging outward (0.35 rad), slowing; the white light pooled flat on the concrete to the clean "
     "edge; the black street; exactly on the line, one green slide on its side, half in the light (S15.png at 0.05). "
     "Nobody; nothing in the dark. A 0.8 s hold before the line. (edit) the C4 peak shake (12 frames, 24 px, 6% bump), "
     "step 5's call",
     "the scare peak on this frame: a hard hit with sub-bass, the loudest sound in the episode; then silence under the lines"),
    ('clock-623', ('@', 'S15', 0),
     "(edit only) the corner clock flips to '6:23 PM' on frame 1",
     '(none)'),
    ('door-settles', ('B17', 0.0),
     "the door swings and slows, settling shut (laundromatDoorOpen = 0.35 e^(-1.2t) cos^2(2.2t), the state's 'settle'): shut "
     "by S15's last frame (S15-end: the door shut, the same slide); the running dryer still turns, tiny, through the glass",
     "the door's slow creak as it settles shut, under the lines (no dryer sound after the black: silence under the lines)"),
    ('tally-4', ('B17', 'gone.'),
     "(edit only) the corner tally ticks 'RULES BROKEN: 3' -> '4' in red on 'gone': no stamp, no sound",
     '(none)'),
    # ---------------------------------------------------------------- B18 (FREEZE)
    ('freeze', ('@', 'FREEZE', 0),
     "(edit only) FREEZE on S15's last frame (the door shut, the slide on the line) for the rest of the video: the red flash "
     "(RGB 200,0,0 at 60% for 3 frames), the 18% red tint and vignette, the C5 punch-in 100% -> up to 120% eased over 8 "
     "frames about the slide, a red marker circle round the green slide (r 46 px, tracking the punch), the end card '1K "
     "LIKES = PART 5' pops (0.32 s bounce) and stays; the spoken captions, the top label and the tally go off (C5); the "
     "clock '6:23 PM' stays; the end-card zone (x 85-915, y 715-1275) is only black street",
     "the 0.5 s freeze stinger (a dry hit, short tail, under the peak) on this frame, then the CTA over silence"),
    ('cta', ('B18', 'Hit'),
     "(edit only) the CTA captions under the card (HIT 1K LIKES / FOR PART 5. / BEFORE IT / KEEPS BRODY.); when the CTA "
     "voice starts, darken 40% + 3 px blur below the card's top - 20 px (C5)",
     '(voice) NARRATOR, the CTA'),
    ('loop', ('B18', 'Brody.', 'end', 0.0),
     f"(edit only) the freeze holds to the last frame (f{EPISODE_FRAMES - 1}); nothing after the CTA",
     "'Brody.' ends; on the loop it hands over to frame 1's bulb buzz and 'Brody is turning around.' (a hard cut)"),
]

# Where the step-3 state (lib/ep04-set.js), a still or a doc timed the moment differently (text only: the event time
# above is the one to follow).
PLAN_NOTES = {
    'cut-his': "frames.json beat_sheet said 2.694 s (7.254 s rounds to f218, 13 ms INSIDE 'His' 7.254-7.405): now 2.6733 "
               "(f217, 7.2333 s, 21 ms before the onset); frames.json updated. ep04-set.js WORDS_P4.B03.His (2.694) is the "
               "onset itself and only switches p4State's segment label",
    'cut-so': "frames.json said 3.14 (19.590 s -> f588, 10 ms inside 'So' 19.590-19.675): now 3.1167 (f587, 19.5667 s); "
              "frames.json updated",
    'cut-one': "frames.json said 4.089 (30.429 s -> f913, 4 ms inside 'One' 30.429-30.640): now 4.06 (f912, 30.4000 s); "
               "frames.json updated; beats.json monster_off_screen_from 30.429 -> the last frame with it on screen is f911 "
               "(30.3667 s)",
    'cut-if': "frames.json said 1.85 (53.020 s -> f1591, 13 ms inside 'If' 53.020-53.100): now 1.83 (f1590, 53.0000 s); "
              "frames.json updated",
    'clock-spin': "ep04-set.js B10 clockSpin [0, 0.5] (an edit-only overlay: nothing renders it); here the spin lands at "
                  "0.4 s, on the frame the screens light (cause -> result), 0.12 s before 'Your'",
    'screen-1': "beats.json: 'in the 0.5 s lead ... both screens light up and buzz'; S10.png (0.05) dark, S10-b10 (0.75) lit: "
                "the light frames are set here, 0.40 and 0.4667 s (before 'Your' at 0.521)",
    'door-open': "beats.json B09 action and marks say the door 'swings in' on the bell; the bible lock (the glass door opens "
                 "OUT, push bar inside) and the approved S08.png ('swung out') win",
    'cut-one-note': '',
    'flinch': "beats.json B01 action: 'as he turns, the edge of his shadow on the door creeps toward its lit fingertips'; the "
              "step-3 review fix (CREEP_P4, approved with the stills) makes B01 the flinch DOWN and away (the gap opens, the "
              "edge drops away) and B02 the creep toward them: the approved stills win",
    'thumb-pump': "beats.json B05 emotion: 'Brody ... claps once and throws a thumb at the front door'; the cut on 'Then' "
                  "lands on S05.png with the arm already out (the clap would be off screen, in S03b, and has no sfx): the "
                  "clap is dropped, the thumb pumps on 'leave'",
    'cut-one': "frames.json said 4.089 (30.429 s -> f913, 4 ms inside 'One' 30.429-30.640): now 4.06 (f912, 30.4000 s); "
               "frames.json updated. beats.json B08 action: 'the door opens inward and the boys back out'; S07.png (0.06 s "
               "after the cut) has it already standing open: it opens on the cut, unseen (the latch on the cut)",
    'sock-squeak': "beats.json B12 sfx 'one slow sneaker squeak' and B13 action \"Milo's sneakers\": the bible locks Milo in "
                   "white socks, no shoes (S09-b13 already socks): a sock squeak",
    'cut-thats': "beats.json B15 sfx \"Brody's chair scrapes\": Brody sits cross-legged on the folding table (S11), Milo in "
                 "the chair; the scrape is the table skidding as he springs off it (or Milo's chair as his head snaps: the "
                 "sound step's call)",
    'head-turn': "beats.json B14 marks \"'Brody': Milo's head turns slowly to Brody\"; S11-b14 at 'Brody' + 0.6 has the head "
                 "turned: a 0.6 s turn from 'Brody' would be fast (C3: 1.1-1.45 s), so the turn is centred on the word: "
                 "starts 0.6 s before, lands on 'bait.'",
    'chin-lift': "S14.png ('If' + 0.25) already has his chin up and S09-b13 (0.8) his head down: the lift is a cut on the "
                 "action across S09b -> S14a (beats.json: 'Milo looks down at his own feet, then slowly lifts his chin')",
    'empty-strip': "VIDEO_RULES C2: a shot over 4 s gets a visible change ~60% through (a snap punch-in or a push); S08b is "
                   "4.13 s with nothing moving (the voice is the change): a slow creep is allowed, not required",
    'scare-peak': "Part 3 put its C4 peak shake on its scare peak (timeline 'shakes'); listed again here as the default",
    'door-shut': "ep04-set.js: shut0 = B08 dur - 0.6 = 5.03 s, closed at dur - 0.05 = 5.58 s (S07's last frame is B08 "
                 "5.5967 s)",
}
PLAN_NOTES.pop('cut-one-note')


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
    for b in beats:  # the measured beat times (timing.json) are the source; beats.json must agree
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
               [x for x in words if x['beat'] == beat and x['w'].rstrip('.,!?;:') == w.rstrip('.,!?;:')]
        if len(hits) < n:
            raise KeyError(f"{beat}: no word {w!r} (#{n}) in {[x['w'] for x in words if x['beat'] == beat]}")
        return hits[n - 1]

    # ---------------------------------------------------------------- spans from the storyboard's beat_sheet
    setup_of = {f['file']: f['setup'] for f in man['frames']}
    rows = man['beat_sheet']
    assert [r['beat'] for r in rows] == [b['id'] for b in beats], 'beat_sheet must list every beat in order'
    spans = []  # (setup, beat, beat-local from, kind, file, entry)
    same_shot = []  # (beat, entry): a later moment of the span before it (no cut)
    for r in rows:
        b = B[r['beat']]
        on, sheet_cuts = [], []
        for i, f in enumerate(r['frames']):
            su = setup_of[f['file']]
            on.append(su)
            if f.get('same_shot'):
                assert i and on[-2] == su, f"{r['beat']} {f['file']}: same_shot must follow its own setup"
                same_shot.append((r['beat'], f))
                continue
            kind = 'freeze' if b.get('freeze') else 'clip'
            spans.append((su, r['beat'], float(f['from']), kind, f['file'], f))
            if i:
                sheet_cuts.append((float(f['from']), su))
            if 'black_to' in f:
                assert abs(f['black_to'] - (b['end'] - b['start'])) < 1e-6, 'the black runs to the beat end'
                spans.append(('BLACK', r['beat'], float(f['to']), 'black', None, None))
                sheet_cuts.append((float(f['to']), 'BLACK'))
        dedup = [s for i, s in enumerate(on) if i == 0 or on[i - 1] != s]
        assert dedup == list(b['shots']), f"{r['beat']}: beat_sheet shows {dedup}, beats.json lists {b['shots']}"
        plan = [(s['at'], s['setup']) for s in b['segments'][1:]]
        assert len(plan) == len(sheet_cuts), (r['beat'], plan, sheet_cuts)
        for (at, su), (frm, su2) in zip(plan, sheet_cuts):
            assert su == su2, (r['beat'], su, su2)
            if isinstance(at, str):
                f_ = next(f for f in r['frames'] if float(f['from']) == frm and not f.get('same_shot'))
                rule = CUT_RULES.get((r['beat'], f_['file'], f_.get('variant')))
                assert rule and rule[0] == 'before' and rule[1].rstrip('.') == at.rstrip('.'), (r['beat'], at, rule)
            else:
                assert abs(at - frm) < 1e-6, f"{r['beat']}: the {su} cut at {frm}, beats.json says {at}"

    # each span's start -> a cut frame; CUT_RULES put the in-beat cuts on words
    cuts_moved, starts = [], []
    for su, beat, frm, kind, file, entry in spans:
        rule = CUT_RULES.get((beat, file, None)) if file else None
        if rule:
            w = word(beat, rule[1])
            f0 = int(math.floor(w['start'] * FPS + 1e-7))
            assert abs((f0 / FPS - B[beat]['start']) - frm) <= 0.5 / FPS + 1e-6, \
                f"{beat} {file}: frames.json beat_sheet says from {frm}, the cut rule gives {f0 / FPS - B[beat]['start']:.4f}"
            cuts_moved.append((beat, su, rule, f0))
        else:
            f0 = fr(B[beat]['start'] + frm)
        starts.append((su, beat, kind, f0, file, entry))
    # merge a span that starts at its beat's start right after the same setup (a take running on across the beat)
    apps = []
    for su, beat, kind, f0, file, entry in starts:
        if apps and apps[-1]['setup'] == su and apps[-1]['kind'] == kind and f0 == fr(B[beat]['start']):
            apps[-1]['beat_ids'].append(beat)
            continue
        apps.append({'setup': su, 'kind': kind, 'frame0': f0, 'beat_ids': [beat]})
    for a, nxt in zip(apps, apps[1:] + [None]):
        a['frame1'] = nxt['frame0'] if nxt else total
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
            letter = None if count[a['setup']] == 1 else 'abcdefgh'[k]
            sid = a['setup'] + (letter or '')
            seg = {'id': sid, 'kind': 'clip', 'shot': a['setup'], 'scene': f"scenes/ep04/{a['setup']}.js", 'seg': letter,
                   'clip': f'render/clips/{sid}.mp4'}
        elif a['kind'] == 'black':
            b0 = B[a['beat_ids'][0]]
            seg = {'id': 'BLACK', 'kind': 'black', 'frozen': True, 'rgb': [0, 0, 0],
                   'note': f"true black made in the edit ({b0['id']} {f0 / FPS - b0['start']:.2f}-{f1 / FPS - b0['start']:.2f} s: "
                           "Brody's front foot past the light's edge, hard cut, 1.0 s of total silence; the take is never "
                           "shown; intra-coded so no ghost of the frame before survives); nothing to render"}
        else:
            src = segs[-1]
            assert src['kind'] == 'clip' and src['shot'] == a['setup'], 'the freeze must hold the clip before it'
            seg = {'id': 'FREEZE', 'kind': 'freeze', 'frozen': True, 'shot': a['setup'],
                   'source': {'segment': src['id'], 'clip': src['clip'], 'local_frame': src['frames'] - 1,
                              'frame': src['frame1'] - 1},
                   'note': f"the last frame of the {src['id']} clip held to the last frame (f{total - 1}), made in the "
                           "edit (red flash, tint, the C5 punch-in, the circle round the green slide, the end card)"}
        seg.update({'start': round(f0 / FPS, 4), 'end': round(f1 / FPS, 4), 'frame0': f0, 'frame1': f1, 'frames': f1 - f0,
                    'dur': round((f1 - f0) / FPS, 4)})
        seg['beats'] = []
        for bid in [b['id'] for b in beats]:
            bf0, bf1 = beat_frames(bid)
            if bf0 < f1 and bf1 > f0:
                seg['beats'].append({'beat': bid, 'local_from': round((max(bf0, f0) - f0) / FPS, 4),
                                     'local_to': round((min(bf1, f1) - f0) / FPS, 4),
                                     'beat_t0': round(f0 / FPS - B[bid]['start'], 4)})
        seg['stills'], seg['events'] = [], []
        segs.append(seg)

    # ---------------------------------------------------------------- frame-exact asserts
    assert [s['id'] for s in segs] == EXPECTED, [s['id'] for s in segs]
    assert segs[0]['frame0'] == 0 and segs[-1]['frame1'] == total == EPISODE_FRAMES
    for a, b in zip(segs, segs[1:]):
        assert a['frame1'] == b['frame0'], f"gap/overlap between {a['id']} and {b['id']}"
    for s in segs:
        assert s['frames'] > 0 and s['frames'] == round(s['end'] * FPS) - round(s['start'] * FPS), s['id']
        assert round(s['dur'] * FPS) == s['frames'], s['id']  # animate.js renders round(dur*fps) frames
    assert sum(s['frames'] for s in segs) == total
    assert len({s['id'] for s in segs}) == len(segs)
    byid = {s['id']: s for s in segs}
    assert [b['beat'] for b in byid['S06']['beats']] == ['B06', 'B07'], 'S06 runs on from B06 through B07'
    assert byid['S12']['frame0'] == fr(B['B11']['start']) and byid['S12']['frame1'] == fr(B['B12']['start'])
    assert byid['S01a']['frame0'] == 0 and byid['S01a']['frame1'] == fr(B['B02']['start'])

    # ---------------------------------------------------------------- cuts: none inside a spoken word
    cuts = []
    for a, b in zip(segs, segs[1:]):
        f = b['frame0']
        t = f / FPS
        inside = [w for w in words if w['start'] < t - 1e-9 and t + 1e-9 < w['end']]
        assert not inside, f"cut {a['id']} -> {b['id']} at {t:.4f} lands inside {inside[0]['w']!r}"
        prev = max((w for w in words if w['end'] <= t + 1e-9), key=lambda w: w['end'], default=None)
        nxt = min((w for w in words if w['start'] >= t - 1e-9), key=lambda w: w['start'], default=None)
        beat = beat_of(f)
        moved = next((m for m in cuts_moved if m[3] == f), None)
        if moved:
            assert nxt['w'].rstrip('.,!?;:') == moved[2][1].rstrip('.') and -1e-9 <= nxt['start'] - t < 1 / FPS, (a['id'], b['id'])
        sits = (f"on {nxt['w']!r} (onset {nxt['start']:.3f}; the frame boundary " +
                (f"{round((nxt['start'] - t) * 1000)} ms before it)" if nxt['start'] - t > 1e-6 else "exactly on it)")
                if moved else 'in a word gap')
        cuts.append({
            'frame': f, 't': round(t, 4), 'from': a['id'], 'to': b['id'],
            'kind': {'freeze': 'freeze', 'black': 'black'}.get(b['kind'], 'beat' if f == fr(beat['start']) else 'in-beat'),
            'beat': beat['id'], 'beat_local': round(t - beat['start'], 4) + 0.0, 'sits': sits,
            'gap': {'after': prev and f"{prev['beat']} {prev['w']!r} ends {prev['end']:.3f}",
                    'before': nxt and f"{nxt['beat']} {nxt['w']!r} starts {nxt['start']:.3f}",
                    'clear_after_ms': prev and round((t - prev['end']) * 1000),
                    'clear_before_ms': nxt and round((nxt['start'] - t) * 1000)},
            **({'rule': f"before {moved[2][1]!r}"} if moved else {}),
        })
        if b['kind'] == 'black':  # the cut to black at B16 4.18 s (beats.json): in the gap after 'in.'
            assert f == fr(B['B16']['start'] + 4.18) and prev['w'] == 'in.' and not moved

    # ---------------------------------------------------------------- events
    events = []
    for idx, (eid, anchor, picture, sound) in enumerate(EVENTS):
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
              'anchor': desc, 'edit_only': edit_only, 'picture': picture, 'sound': sound, '_i': idx}
        if eid in PLAN_NOTES:
            ev['plan'] = PLAN_NOTES[eid]
        assert 0 <= ev['local_frame'] < seg['frames'] and ev['local'] > -0.5 / FPS, eid
        ev['local'] = max(ev['local'], 0.0)
        if seg['kind'] != 'clip':
            assert edit_only, f'{eid}: only edit-only events can sit in {seg["id"]}'
        events.append(ev)
    # the captions (every one edit-only): one event per beat at its first spoken word, from beats.json
    for b in beats:
        w0 = min((w for w in words if w['beat'] == b['id']), key=lambda w: w['start'])
        f = fr(w0['start'])
        seg = next(s for s in segs if s['frame0'] <= f < s['frame1'])
        events.append({'id': f"captions-{b['id']}", 't': round(w0['start'], 4), 'frame': f, 'segment': seg['id'],
                       'local': max(0.0, round(w0['start'] - seg['frame0'] / FPS, 4)), 'local_frame': f - seg['frame0'],
                       'beat': b['id'], 'beat_local': round(w0['start'] - b['start'], 4), 'anchor': f"{b['id']} {w0['w']!r}",
                       'edit_only': True, 'picture': f"(edit only) the spoken captions: {b['captions']}",
                       'sound': f"(voice) {', '.join(dict.fromkeys(b['speakers']))}", '_i': 10000 + int(b['id'][1:])})
    events.sort(key=lambda e: (e['frame'], e['_i']))
    for e in events:
        e.pop('_i')
        s = byid[e['segment']]
        s['events'].append({k: e[k] for k in ('id', 'local', 'local_frame', 't', 'frame', 'edit_only', 'picture', 'sound')}
                           | ({'plan': e['plan']} if 'plan' in e else {}))
    assert len({e['id'] for e in events}) == len(events)
    assert set(PLAN_NOTES) <= {e['id'] for e in events}, set(PLAN_NOTES) - {e['id'] for e in events}
    E = {e['id']: e for e in events}

    # ---------------------------------------------------------------- the locked script's timings
    for sid, w, beat in (('S02b', 'His', 'B03'), ('S05a', 'Then', 'B05'), ('S06', 'So', 'B06'), ('S07', 'One', 'B08'),
                         ('S09a', 'Bro.', 'B09'), ('S11a', 'Last', 'B10'), ('S14a', 'If', 'B13'), ('S14b', 'It', 'B14'),
                         ('S11c', "That's", 'B15')):
        assert byid[sid]['start'] <= word(beat, w)['start'] < byid[sid]['start'] + 1 / FPS, f"{sid} must cut on {w!r}"
    assert E['frame1']['frame'] == 0 and E['gap-open']['frame'] <= 30, 'the gap opens within the first second'
    assert E['cut-his']['segment'] == 'S02b' and E['shadow-below']['segment'] == 'S02b'
    assert E['thumb-jab']['segment'] == 'S04' and E['duck']['segment'] == 'S04' and E['look-up']['frame'] < E['thumb-jab']['frame']
    assert E['dim']['segment'] == 'S03b' and E['cut-then']['frame'] == byid['S05a']['frame0']
    assert E['step-in']['segment'] == E['punch-laundry']['segment'] == 'S06' and E['step-in']['frame'] < E['punch-laundry']['frame']
    assert E['punch-laundry']['frame'] == fr(word('B07', 'laundry.')['start'])
    assert E['prop']['frame'] < E['prop-down']['frame'] < E['back-off']['frame'] < byid['S05b']['frame1']
    assert E['door-shut']['segment'] == 'S07' and E['door-open']['segment'] == 'S08a'
    assert E['wave']['segment'] == E['slide-lift']['segment'] == 'S09a' and E['wave']['frame'] < E['slide-lift']['frame']
    assert E['screen-1']['segment'] == E['screen-2']['segment'] == 'S10' and E['screen-2']['frame'] < fr(word('B10', 'Your')['start'])
    assert E['tap-1']['segment'] == E['point']['segment'] == 'S11a'
    assert E['window-dark']['segment'] == 'S12' and E['window-dark']['frame'] == fr(word('B11', 'dark.')['start'])
    assert E['head-turn']['segment'] == E['turned']['segment'] == 'S11b'
    assert 1.1 <= (E['turned']['t'] - E['head-turn']['t']) <= 1.45, 'C3: head turns take 1.1-1.45 s'
    assert E['panel-tick']['segment'] == 'S14b' and E['chin-lift']['segment'] == 'S09b'
    assert E['cut-thats']['segment'] == E['milo-snaps']['segment'] == 'S11c'
    assert E['arm-in']['segment'] == 'S08c' and E['foot-past-edge']['local_frame'] == byid['S08c']['frames'] - 1
    assert E['black']['frame'] == byid['BLACK']['frame0'] == fr(B['B16']['start'] + 4.18) and byid['BLACK']['frames'] == 30
    assert E['scare-peak']['frame'] == byid['S15']['frame0'] == fr(B['B17']['start'])
    assert word('B17', 'One')['start'] - byid['S15']['start'] >= 0.8, 'the 0.8 s hold before the line'
    assert E['freeze']['frame'] == byid['FREEZE']['frame0'] == fr(B['B18']['start'])
    assert byid['FREEZE']['frames'] == total - fr(B['B18']['start'])

    # ---------------------------------------------------------------- the monster: lit, frozen, off screen from 'One'
    one = byid['S07']['frame0']
    for s in segs:
        if s['kind'] != 'clip':
            s['monster'] = {'on_screen': False, 'where': 'nothing rendered (edit-made)'}
            continue
        su = s['shot']
        if su in LAUNDROMAT:
            s['monster'] = {'on_screen': False, 'in_scene': False,
                            'where': 'never in the laundromat, never on the street, never seen in the dark: not built'}
        else:
            st, what = MONSTER[su]
            s['monster'] = {'on_screen': st == 'on screen', 'in_scene': st != 'not in frame', 'where': what}
            if st != 'not in frame':
                s['monster']['pose'] = ("makeFrozenGuest(scene) (lib/ep04-set.js): Part 3's freeze pose, poseGuest(guest, "
                                        "FREEZE_EPT) once at build; NEVER re-posed per frame and NEVER from Part 4's epT")
                s['monster']['moves'] = 'nothing: no breath, no drift, no blink (it is lit in every frame)'
        assert not (s['monster']['on_screen'] and s['frame0'] >= one), f"{s['id']}: nothing of it on screen after 'One'"
    assert [s['id'] for s in segs if s['monster'].get('on_screen')] == ['S01a', 'S02a', 'S02b', 'S04', 'S05a', 'S01b', 'S05b']

    # ---------------------------------------------------------------- params (what each module needs from the edit)
    for s in segs:
        if s['kind'] != 'clip':
            continue
        p = {'segment': s['id']}
        if s['seg']:
            p['seg'] = s['seg']
        p['epT0'] = round(s['frame0'] / FPS, 6)
        su = s['shot']
        if su in LAUNDROMAT:
            p['dryer'] = {'drive': "L4.userData.setDryer(dryerAngleAt(epT0 + t, OPEN_P4.q14)) every frame (and sub-frame)",
                          'seen': DRYER_SEEN[su]}
        if su in ('S09', 'S14'):
            p['restage'] = 'A' if su == 'S09' else 'B'
        s['params'] = p
    vo = view_offset(MATCH_P3['zoom'], MATCH_P3['fix'])
    half = math.radians(S19_WIDE['fov'] / 2)
    byid['S01a']['params']['match_part3'] = {
        'camera': S19_WIDE, 'view_offset_1080': {'fullWidth': 1080, 'fullHeight': 1920, 'x': vo[0], 'y': vo[1], 'width': vo[2], 'height': vo[3]},
        'zoom': MATCH_P3['zoom'], 'fix_px_1080': MATCH_P3['fix'],
        'fix_frac': [round(MATCH_P3['fix'][0] / 1080, 6), round(MATCH_P3['fix'][1] / 1920, 6)],
        'call': "punchIn(camera, W, H, 1.13, 993.9 * W / 1080, 1276.0 * H / 1920) (lib/ep02v2-s0813.js: camera.setViewOffset(W, "
                "H, x, y, W / 1.13, H / 1.13), x = cx (1 - 1 / 1.13)); exact at any render size (540x960 previews too)",
        'fov_equivalent_deg': round(math.degrees(2 * math.atan(math.tan(half) / MATCH_P3['zoom'])), 3),
        'fov_note': "for reference only: that fov would zoom about the frame centre; the crop is off centre (its centre at "
                    f"source px ({vo[0] + vo[2] / 2:.1f}, {vo[1] + vo[3] / 2:.1f})), so use the view offset, not a fov change",
        'hold': f"every frame of S01a (f0-f{byid['S01a']['frame1'] - 1}, the whole of B01): the camera locked off with this "
                "view offset; the cut to S02a ends it; S01b (B06) uses the approved S01 framing (no view offset)",
        'on_screen_scale': "every on-screen distance in S01a is x1.13 of the S01 still's (the silgap probe must apply the view offset)",
        'not_matched': "Part 3's edit-made freeze look (the red flash/tint, the vignette, the darkening and blur under the end "
                       "card, the overlays) is not part of the picture: frame 0 is the clean picture under them"}
    byid['S01b']['params']['framing'] = "the approved S01 framing: S19_CAMERA (pos, target, fov 50), no view offset"
    byid['S06']['params']['punch'] = {'zoom': 1.2, 'at_px_1080': [700, 600], 'local_frame': E['punch-laundry']['local_frame'],
                                      'how': "S06.js PUNCH: punchIn(camera, W, H, 1.2, 700 * W / 1080, 600 * H / 1920) from this "
                                             "local frame to the end of the segment (a snap: one frame, no ease)"}
    byid['S05b']['params']['lens'] = 'CAMERA_B08 (S05.js: the same position, fov 74)'
    byid['S05a']['params']['lens'] = 'CAMERA (S05.js, fov 81)'
    byid['S11c']['params']['lens'] = 'CAMERA_B15 (S11.js: wider, pitched down)'
    for sid in ('S11a', 'S11b'):
        byid[sid]['params']['lens'] = 'CAMERA (S11.js)'
    byid['S02b']['params']['light'] = "beam-raised to SHADOW_P4.closeCheat, raise = the state's raiseK (B03 [0.3, 'hand'])"

    # ---------------------------------------------------------------- the approved stills are passed through
    for st in man['frames']:
        for is_also, bt in [(False, {'beat': st['beat'], 't': st['t']})] + [(True, x) for x in st.get('also', [])]:
            T = B[bt['beat']]['start'] + bt['t']
            f = fr(T)
            s = next(x for x in segs if x['frame0'] <= f < x['frame1'])
            prev = next((p for p in segs if p['frame1'] == s['frame0']), None)
            at_cut = s.get('shot') != st['setup']
            ok = not at_cut or (f - s['frame0'] <= 1 and prev and prev.get('shot') == st['setup'])
            assert ok, f"{st['file']} at {bt['beat']} {bt['t']}: the timeline shows {s['id']} there"
            host = prev if at_cut else s
            rec = {'file': st['file'], 'beat': bt['beat'], 'beat_t': bt['t'], 't': round(T, 4), 'frame': f,
                   'local': max(0.0, round(T - host['frame0'] / FPS, 4)), 'local_frame': f - host['frame0']}
            if at_cut:
                rec['note'] = ("the frame at the cut: render it as this segment's LAST frame's look" if f == s['frame0'] else
                               "the frame at the cut: its t (rendered before the cut moved to the frame boundary before the "
                               "word) now falls 1 frame into the next segment; render it as this segment's LAST frame's look")
                rec['local_frame'] = host['frames'] - 1
                rec['local'] = round(rec['local_frame'] / FPS, 4)
            if is_also:
                rec['also'] = True
            for k, r_ in RESTAGE.items():
                if st['file'] in r_['stills']:
                    rec['restage'] = k
            host['stills'].append(rec)
            if s['kind'] == 'freeze':  # the freeze holds the source clip's last frame: that frame must be this still
                src = byid[s['source']['segment']]
                src['stills'].append(dict(rec, local=round(src['dur'] - 1 / FPS, 4), local_frame=src['frames'] - 1,
                                          note=f"held by the FREEZE ({bt['beat']} t {bt['t']}): this clip's LAST frame"))
    for s in segs:
        s['stills'].sort(key=lambda r: (r['local_frame'], r['file']))
    for (beat, f) in same_shot:  # a same_shot moment sits inside the take, no cut before it
        T = B[beat]['start'] + f['from']
        s = next(x for x in segs if x['frame0'] <= fr(T) < x['frame1'])
        assert s['shot'] == setup_of[f['file']] and fr(T) > s['frame0'], (beat, f['file'])

    # ---------------------------------------------------------------- THE CREATOR'S RULE: lines ending < 0.1 s before a cut
    cut_ts = [c['t'] for c in cuts]
    near, through, gaps_all = [], [], []
    for ln in lines:
        a, z = ln['words'][0]['start'], ln['words'][-1]['end']
        for c in cuts:
            if a < c['t'] < z:
                through.append({'beat': ln['beat'], 'sentence': ln['sentence'], 'text': ln['text'], 'cut': c['t'], 'to': c['to']})
        nxt = min((t for t in cut_ts if t >= z), default=None)
        if nxt is not None:
            gaps_all.append((round((nxt - z) * 1000), ln['beat'], ln['sentence'], ln['text']))
            if nxt - z < 0.1:
                c = next(c for c in cuts if c['t'] == nxt)
                near.append({'beat': ln['beat'], 'sentence': ln['sentence'], 'speaker': ln['speaker'], 'text': ln['text'],
                             'end': round(z, 3), 'cut': nxt, 'cut_frame': c['frame'], 'to': c['to'], 'gap_ms': round((nxt - z) * 1000)})
    gaps_all.sort()
    assert not through, through

    # ---------------------------------------------------------------- every disagreement found while building this
    disagreements = [
        "Cut frames: frames.json beat_sheet put the cuts on 'His' (B03 2.694), 'So' (B06 3.14), 'One' (B08 4.089) and 'If' "
        "(B13 1.85) at the word onsets themselves; each rounds to a frame 4-13 ms INSIDE the word. The cuts sit on the last "
        "frame boundary at or before the onset: B03 2.6733 (f217), B06 3.1167 (f587), B08 4.06 (f912), B13 1.83 (f1590); "
        "frames.json beat_sheet updated and beat-sheet.jpg rebuilt. 'Then', 'Bro.', 'Last', 'It' and \"That's\" already "
        "round to the boundary before their onsets ('Bro.' at 34.300 s is exactly a frame boundary). ep04-set.js WORDS_P4 "
        "keeps the onsets (p4State's segment label and ramps only; nothing reads it for the cuts).",
        "Stills at a moved cut: S03-end.png (B03 t 2.693, 'just before the cut on His') now falls 1 frame past the cut "
        "(f218 = S02b frame 1): it is S03a's last frame's look (f216, t 2.6400 in the beat). S03-b05 (B05 3.4) and S05-end "
        "(B08 4.039) are likewise the last frames of S03b and S05b.",
        "B09: beats.json action and marks say the glass door 'swings in' on the bell; the bible lock (opens OUT, push bar "
        "inside) and the approved S08.png ('swung out') win: it swings out, toward the street.",
        "B01: beats.json action has the shadow edge creeping toward its fingertips as he turns in B01; the approved step-3 "
        "review fix (CREEP_P4, S01-end) makes B01 the flinch down and away (the gap opens to >= 60 px at 1080 by 0.3 s, the "
        "edge drops away) and B02 the creep toward them (S02: 169 -> 61 px). The approved stills win.",
        "B05: beats.json emotion has Brody clap once and throw a thumb at the front door; the cut on 'Then' lands on S05.png "
        "with his arm already out (the clap would be off screen in S03b, with no sfx): no clap, a small thumb pump on 'leave'.",
        "B08: beats.json action 'the door opens inward and the boys back out'; S07.png (0.06 s after the cut on 'One') has "
        "the door standing wide open (S07's OPEN_K cheat): it opens on the cut, unseen; the latch is heard on the cut.",
        "B08: beats.json monster_off_screen_from 30.429 (the onset of 'One'); the cut is on the frame boundary before it "
        "(f912, 30.400 s): the last frame with it on screen is S05b's last, f911 (30.367 s).",
        "B10: beats.json 'in the 0.5 s lead the clock spins ... and both screens light up and buzz'; ep04-set.js clockSpin "
        "[0, 0.5]. Here the clock (edit only) spins 0-0.4 s and lands on the frame Brody's screen lights (0.40 s; Milo's 2 "
        "frames later), both before 'Your' (0.521 s): time passes, then the phones wake.",
        "B12/B13: beats.json sfx 'one slow sneaker squeak' and B13 \"Milo's sneakers\"; the bible locks Milo in white socks, "
        "no shoes: a sock squeak; socks on the floor (S09-b13 already).",
        "B15: beats.json sfx \"Brody's chair scrapes\"; Brody sits cross-legged on the folding table (S11), Milo has the "
        "chair: the scrape is the table skidding as Brody springs off it (or Milo's chair as his head snaps).",
        "B14: beats.json marks \"'Brody': Milo's head turns slowly to Brody\" and S11-b14 ('Brody' + 0.6) shows it turned: "
        "a turn from 'Brody' to that still is 0.6 s (C3 wants 1.1-1.45 s); the turn is centred on 'Brody' (from 0.6 s "
        "before it to 'bait.', 1.18 s).",
        "B13: beats.json \"Milo looks down at his own feet, then slowly lifts his chin\"; S09-b13 (0.8) has his head down and "
        "S14.png ('If' + 0.25) his chin up: the lift is a cut on the action across S09b -> S14a.",
        "B15: S08b is 4.13 s of the empty strip with nothing moving (the voice is the change); VIDEO_RULES C2 asks for a "
        "visible change in a shot over 4 s: a slow creep (100% -> ~108%) is allowed there; not required by the script.",
        "B17: after the black the running dryer still turns (tiny, through the glass in S15: the probe sees it at x 214-246, "
        "y 37-176) but OUTLINE.md keeps its sound from the bell to the black only (silence under the lines).",
        "Re-stages A and B (approved for this step): S09.png, S09-end.png, S09-b13.png, S14.png, S14-end.png and S14-b14.png "
        "are re-rendered by the S09/S14 animators into storyboard/ under the same names (frames.json 'what' to match); "
        "until then the stills in the repo show the old framing (the timeline's stills entries carry restage A/B).",
        "render_timeline.py passes a scene only {segment, seg, dur, fps}; the per-segment 'params' here (the frame-1 view "
        "offset, the punch-in, the dryer, the lens) reach a module only if it reads them by params.segment from its own "
        "constants, or if render_timeline.py forwards s['params'] (a one-line additive change, not made in this step).",
        f"The runtime is {runtime} s = {runtime * FPS:.1f} frames: the episode is {total} frames ({total / FPS:.3f} s); "
        f"the freeze absorbs the extra {total / FPS - runtime:.3f} s and the mix is padded with "
        f"{round((total / FPS - runtime) * 1000)} ms of silence.",
    ]

    rendered = sum(s['frames'] for s in segs if s['kind'] == 'clip')
    doc = {
        'fps': FPS, 'size': list(SIZE), 'story_version': STORY_VERSION, 'duration': runtime, 'frames': total,
        'rendered_frames': rendered,
        'frame1_match': {
            'what': "Part 4's frame 0 = Part 3's last picture frame (under its overlays)", **MATCH_P3,
            'view_offset_1080': dict(zip(('x', 'y', 'width', 'height'), vo)), 'segment': 'S01a',
            'how': "S01a renders S01's camera (Part 3's S19 wide) with camera.setViewOffset(1080, 1920, x, y, width, height) "
                   "(lib/ep02v2-s0813.js punchIn(camera, W, H, 1.13, 993.9 * W / 1080, 1276.0 * H / 1920)), held for B01; "
                   "S01b (B06) uses the approved S01 framing"},
        'monster': {
            'module': 'tools/storyboard/lib/ep04-set.js makeFrozenGuest (-> lib/ep03-guest-pose.js poseGuest(guest, FREEZE_EPT), never edited)',
            'rule': "it is lit in EVERY frame it appears in (B01-B08) and so never moves: no breath, no drift, no blink, the "
                    "same frozen pose (Part 3's freeze) in every frame of S01a/b, S02a/b, S04, S05a/b; nothing of it on "
                    f"screen from f{one} (30.400 s, the cut on 'One') to the end; never in the laundromat, on the street or "
                    "in B11's window; the driver's voice comes from the dark; it never touches anyone: >= 20 px at phone "
                    "size (360x640) to any boy every frame, frame 0 exempt (Part 3's own gap, OUTLINE.md), open by B01 0.3 s; "
                    "its feet never pass Brody's threshold; the colour lock GUEST_LOCK_P4 (putty-gray head, a dark brass "
                    "lens that never glows, the navy blazer)",
            'freeze_ept': 2452 / 30, 'self_test': "scratch monster_freeze_selftest.mjs (this step): S01 9 builds, S02 9, S04 5, "
                                                  "S05 10: every point and every mesh world matrix identical to Part 3's "
                                                  "guestAtBrodyDoor(FREEZE_EPT) (max diff 0), soles on the threshold"},
        'restage': RESTAGE,
        'dryer': {'module': 'lib/ep04-set.js dryerAngleAt(T, OPEN_P4.q14) (q14 tumble: 0.8 rev/s from T 0; never stops)',
                  'rule': "every laundromat segment (S08-S15) drives L4.userData.setDryer(dryerAngleAt(epT0 + t)) every frame and "
                          "sub-frame, whether or not the drum is in frame, so the tumble is continuous across cuts and re-stages",
                  'seen': DRYER_SEEN},
        'layout': {'caption_band_y': [1150, 1270], 'top_zone_y_lt': 330, 'side_columns_x': [60, 960],
                   'end_card_from': 'B18 (FREEZE)', 'end_card': {'x': [85, 915], 'y': [715, 1275]},
                   'rule': "faces and clues out of the caption band, the top zone and the side columns in every frame; from "
                           "B18 only black street inside the end card box (S15's last frame)"},
        'locks': ["Brody's grin decal never changes; no lip-sync (mouth decals never move)",
                  "Brody's orange wristband on his RIGHT wrist; slides: BLUE on the right foot, GREEN on the left (the one on "
                  "the line in S15)",
                  "Milo: white socks, no shoes (even where the script says 'sneakers'); black joggers; matte black hair",
                  "the laundromat is SHADOWLESS: no light there casts a shadow ('laundromat' light state)",
                  "the apartment is lit only by Milo's flashlight beam (held, raised, dimmed, then propped on the TV in B08); "
                  "the corridor light is dead; no streetlight",
                  "the glass door opens OUT (push bar inside, a brass bell)",
                  "phones: plain black, no logos; screens show no text (the notification words are a step-5 overlay)",
                  "no text, brand, logo or game or platform name in any frame; SnackSprint exists only as a spoken name"],
        'punch_ins': [{'id': 'frame1-match', 'segment': 'S01a', 'rendered_in_3d': True, 'zoom': 1.13, 'fix': MATCH_P3['fix'],
                       'frames': [0, byid['S01a']['frames'] - 1]},
                      {'id': 'laundry', 'segment': 'S06', 'rendered_in_3d': True, 'zoom': 1.2, 'at': [700, 600],
                       'frame': E['punch-laundry']['frame'], 'local_frame': E['punch-laundry']['local_frame']}],
        'shakes': [{'id': 'peak-shake', 'frame': E['scare-peak']['frame'], 'frames': 12, 'px': 24, 'bump': 0.06,
                    'note': "C4 'the biggest hit' on the scare peak (as Part 3); step 5's call"}],
        'how': __doc__.strip() + "\n\nNo edit-made punch-ins before the freeze: the frame-1 match (S01a) and 'laundry' (S06) "
               "are rendered in 3D as view offsets of their own lenses; the freeze's C5 punch-in is the edit's (step 5).",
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
    for s in segs:
        print(f"  {s['id']:7s} {s['kind']:6s} seg={str(s.get('seg') or '-'):2s} {s['start']:8.4f}-{s['end']:8.4f}  "
              f"f{s['frame0']:4d}-{s['frame1']:4d}  {s['frames']:4d} fr  {'+'.join(b['beat'] for b in s['beats'])}"
              + ('  [monster on screen]' if s.get('monster', {}).get('on_screen') else ''))
    print('cuts:')
    for c in cuts:
        g = c['gap']
        print(f"  f{c['frame']:4d} {c['t']:8.4f}  {c['from']:6s} -> {c['to']:6s} {c['kind']:7s} {c['beat']} {c['beat_local']:.4f}  "
              f"{c['sits']}; after {g['after']} (+{g['clear_after_ms']} ms), before {g['before']} (-{g['clear_before_ms']} ms)")
    print('events:')
    for s in segs:
        print(f"  {s['id']}: " + ', '.join(f"{e['id']}@{e['local']:.3f}(f{e['local_frame']})" + ('*' if e['edit_only'] else '')
                                           for e in s['events']))
    print("near-cut lines (the creator's rule, < 100 ms):", near or 'none')
    print('closest line ends before a cut:', gaps_all[:6])


if __name__ == '__main__':
    import argparse
    _ap = argparse.ArgumentParser()
    _ap.add_argument('--out', default=None, help='write the timeline here instead of edit/timeline.json (a check copy)')
    main(_ap.parse_args().out)
