# Part 3 look test: the Late Guest

Every image in this folder is a **local 3D storyboard render (three.js)**. None of it is AI-generated, and none of it is a final frame. Each one shows a pose, light and framing to approve or change before any shot is made.

Renderer: `tools/storyboard/render.js`. The scenes are in `tools/storyboard/scenes/ep03/`. The model is `makeGuestHero()` in `tools/storyboard/lib/figures.js`.

## The images

| File | What it is | Scene (re-render) |
|---|---|---|
| `00-contact-sheet.jpg` | Every image below with a label: the four hero frames and then the line-up | - |
| `00-phone-previews.jpg` | Frames A-D at 360x640, about the size they appear in a phone feed | - |
| `A-doorway-dark.jpg` | **A. Dark doorway, 5:59 AM.** Milo's bedroom door is open on the dark room. The Guest stands a few steps inside, stooped under the ceiling, lit only by the bedroom window's faint cold pre-dawn rim, with one brass glint on the peephole. The camera is low in the living room looking up. 1080x1920. | `LOOK-A-DOORWAY.js` |
| `B-reach-dawn.jpg` | **B. Dawn: the reach.** 6:00 AM. The Guest has stepped out of the doorway and stands stooped behind Brody's right shoulder. Its straight long arm is out, and the three-fingered hand has stopped about an inch from his cheek without touching him. Brody stands in the foreground facing the lens, eyes wide, mouth open, not turning around. Gray-gold sun comes through the living-room blinds in slats. 1080x1920. | `LOOK-B-REACH.js` |
| `C-head-closeup.jpg` | **C. Head close-up.** A blank putty-gray cylinder with no face, and the sunk brass peephole. The head tips a little toward the lens and to one side, and the top of the too-small blazer and its gray V show below it. The key is a cold phone flashlight held low, with the dark open doorway behind. 1080x1920. | `LOOK-C-HEAD.js` |
| `D-hand-doorframe.jpg` | **D. Hand around the door frame, at night.** Out of the dark bedroom doorway, three long gray fingers, each with one joint too many, lie across the latch-side casing, bend down around its outer edge and press flat on the living-room wall. The key is a phone-flashlight pool, and the rest of the Guest is in the dark. 1080x1920. | `LOOK-D-FRAME.js` |
| `01-lineup-front.jpg` | Line-up, front view: Milo, Brody and the Guest at their true heights in neutral studio light, with marks at 1 figure (5.25) and 2 figures (10.5) | `LOOK-LINEUP.js` view `front` |
| `02-lineup-3q.jpg` | The same line-up from 3/4 | view `34` |
| `03-lineup-side.jpg` | Profile view showing the stoop | view `side` |
| `04-detail-head.jpg` | Neutral close-up of the head and peephole: the flange, the recessed lens, the dimple and the faint strain marks | view `head` |
| `05-detail-hand.jpg` | Neutral close-up of one hand curled: three fingers with four segments each | view `hand` |
| `06-lineup-front-parts1-2-model.jpg` | For comparison: the same line-up with Parts 1-2's `makeGuest()`, which this test leaves unchanged | view `front`, `"model":"v1"` |

Re-render (from `tools/storyboard`, with an absolute output folder):
`OMP_NUM_THREADS=2 node render.js /abs/out 'scenes/ep03/LOOK-B-REACH.js:1080x1920@{"report":1}'`
The line-up frames are 1920x1080, except head and hand, which are 1080x1080.

## Model check against the bible (section 6 MONSTER LOCK, hands lock; section 13 do-not-copy)

| Lock point | Hero model (`makeGuestHero`) | Result |
|---|---|---|
| About twice a figure's height | Upright 10.27 = 1.96 figures (figure = 5.25). With the default stoop the head top sits just under the 2-figure mark, as the line-up shows. | PASS |
| Stooping | The hips pitch 0.2 rad by default and the head nods forward on a neck pivot. The hero frames use 0.5-0.72 to fit under the 9.5 ceiling (head top 9.41 in B). | PASS |
| Broad flat torso shaped like a door | A slab 2.8 wide, 4.8 tall and 0.72 deep with two molded raised door panels. It is as wide as the room's doors (3.0), so it can't pass through one shoulders-first. | PASS |
| Matte putty-gray plastic, like an unpainted toy | Gray, roughness 0.9, no sheen. It covers the legs too: the default is now bare putty-gray legs, not trousers. | PASS |
| Dark-navy blazer one size too small | The hem rides up over the lower door panel, the sleeves stop well short of the wrists (bare gray forearms show), and the fronts can't close, so the lapels stand open on a gray V. Strain creases at the buttons. | PASS |
| Tiny brass buttons | Three, r 0.06, on the closure line | PASS |
| Extra-long gray fingers, one joint too many, three per hand | Three fingers per hand with four segments each (three joints plus the knuckle). Each is 1.91 long, about 3x the hand block, and every joint can curl. | PASS |
| Head: blank putty-gray cylinder, face decal missing | A rounded cylinder, r 0.74 and h 1.37, with nothing printed on it | PASS |
| One small round brass door peephole sunk in where the face should be | A low brass door-viewer flange (r 0.2) with the lens recessed in a black well. The plastic around it is dimpled (painted into the head texture), with a few faint dark strain hairlines. `setOpen(k)` drives the blink. | PASS |
| Never: tall thin black suit and blank white face (section 13) | It is broad, not thin (width/height 0.27). Its legs are short (4.0, 39% of its height). The blazer is navy and the legs are putty-gray, so there is no black suit and no trousers. The head is a gray toy cylinder. **Watch:** under a hard cold flashlight (frame C) the gray head reads pale. For production, keep the key soft or warm enough that it stays putty-gray, never white. | PASS, with that watch |
| Never: box head with a lens (section 13) | The head is a round cylinder, and its brass part is a door peephole (flange and viewer), not a camera lens | PASS |
| No mouth or teeth, no gore | None anywhere | PASS |

## Every model change (additive; Parts 1-2 render unchanged)

`git diff tools/storyboard/lib/figures.js` adds 224 lines and removes none. `makeGuest()` (Parts 1-2) is untouched: `06-lineup-front-parts1-2-model.jpg` and `scenes/ep01/REF-CAST.js` still render it as before.

New exports in `lib/figures.js`:
- `GUEST_HERO`: the hero model's dimensions (hips 4.0, torso 2.8 x 4.8 x 0.72, blazer, shoulders, sleeve 2.75, forearm, hand 0.78 x 0.62 x 0.6, finger segments 0.52/0.49/0.46/0.44, head r 0.74 h 1.37, peephole height).
- `makeGuestHero({ stoop, neck, headFwd, legs, curl, fingerW })` builds the new hero Guest. Compared with Part 1's model:
  - legs shortened to 4.0 and torso lengthened to 4.8, so it reads more like a door and less tall-and-thin
  - putty-gray legs by default (`legs: 'trousers'` gives navy trousers)
  - a separate blazer shell, one size too small, with lapels, a gray V, collar, closure seam, buttons, pocket flaps and a hem line
  - the head grown to r 0.74, with the sunk door-viewer peephole
  - fingers widened to 0.16 (Part 1's are 0.1) so they read on a phone, and a wider hand block with a wrist crease
- `makeHeadPeephole()`: the brass flange, recessed lens and catchlight, with `setOpen(k)` for the blink.
- `guestHeadTexture()` and `guestHeadGeometry()`: the head's skin, with the dimple and strain marks, and the matching cylindrical UVs. In this pass the strain marks changed from light radial hairlines, which read as eyelashes in close-up, to a few short dark hairlines that run around the dimple.
- `curlGuestFingers(guest, side, curl, { spread })` curls the fingers per hand, per finger or per joint. `guestFingertip(guest, side, f)` returns the world fingertip.
- The rig exposes `root, body, neck, head, torso, blazer, buttons, peephole, armR/L, wristR/L, fingersR/L [3][4], legR/L`. `pose()` works on it.

New scene helpers in `scenes/ep03/look-set.js` change the set only inside the scene that calls them; no shared set module is edited. `openBedroom()` opens Milo's bedroom door and builds the dark bedroom behind it with a window. `bowGuest()` places and stoops the Guest. `reachTo()` aims an arm until the middle fingertip lands on a target. `dawnWindowLight()` is the low sun through the living-room blinds, and `bedroomWindowLight()` is the bedroom window glow. `debugTop()` gives a top-down view for checking the blocking.

## Staging notes (for when these become shots)

- **The doorway is narrower than its shoulders.** The interior doors are 3.0 wide and its shoulders are about 4.6 across the arms. It can only come through stooped and sideways, and that move is worth animating. Frames A and D keep it inside the room. In B it has already stepped out.
- **The arm is straight and long**, about 5.9 from shoulder to middle fingertip. To reach Brody's face it has to stand about 7 units away, in front of the doorway. B places it by walking it along that line until the arm just reaches.
- **No touching.** In B the closest part of the hand (every finger joint and tip, not only the tips) is 0.097 units off Brody's head, about an inch at this scale. `LOOK-B-REACH.js` reports this as `minClear`.
- **The door leaf** swings into the bedroom and covers about x -8.2, z -3.9 to -6.9, so nothing should stand there.
- Earlier B stagings (`mode: 'face'` and `'flee'`, kept in the scene for reference) failed: the reach through the doorway clipped the jamb, the fingers went into Brody's head, and Brody's head filled the frame. The `behind` staging fixes all three.
- **Small hidden cheats:** in B the Guest's off-screen right arm brushes the fridge's edge, and in D its arm passes close to the latch jamb inside the dark. Neither shows in frame. Fix both before animating: turn it a little, or move the fridge for that setup.
- D's fingertip segments sink into the wall by up to about 0.1 (their centre lines end 0.0-0.05 behind the wall face). From this angle it reads as pressing flat, but for a close-up, ease the last joints out.

## Bible conflicts to decide (story / main session)

The creator asked to "show the monster in this part". Section 6's "What we're allowed to show" table doesn't allow that yet:
- **Ep 3 row** allows the lens blinking through a peephole, a peephole appearing in a wall, and one hand curling around a door frame. **D matches it exactly.**
- **A** (a stooped silhouette in a dark doorway) is the **Ep 4-6** row.
- **C** (the head close-up) goes past the **Ep 7-8** row, which allows the head and blazer only in shadow, for one or two frames.
- **B** shows most of the figure and its hand next to a face in dawn light. **"Never: its full body in clear light ... it touching anyone on screen, it moving while lit."** B stays legal on touching (an inch away) and moving (it is frozen: light holds it), but it uses a lit near-full figure. That needs a table change if it is approved.
- If the creator approves a bigger reveal in Part 3, update the table in section 6 (and section 13 if needed) before production. Otherwise use D (and the lens blink) in Part 3, and keep A, B and C for later parts.

## What still needs work for production close-ups

- Head: at close range the cylinder is very clean. A faint mold seam or slight surface wear would make it look more like a toy. Keep the strain marks dark and sparse so they never read as a face.
- Hands: the hand block is a plain rounded box. A slightly tapered back of the hand and knuckle bumps would help in close-ups like D. Animate the joints curling one after another, not all at once.
- Blazer: it reads well in neutral light but goes nearly black in the night frames. A cold rim, or a slightly lighter navy for night scenes, would keep "blazer" readable.
- Frame A could go darker for a pure silhouette. It is lit a little more than the brief so it reads on a phone.
- The optional frame E (behind Milo in the lamp-lit living room) was not made in this pass.
