# Part 4 look test: the laundromat and its shadowless look

These are local three.js storyboard mockups, not AI output. They come from
`tools/storyboard/scenes/ep04/look-laundromat.js`, which builds on `tools/storyboard/lib/ep04-set.js`
(`makeLaundromat`, `laundromatLight`, `LAUND_LOOK`).

| File | What it is |
|---|---|
| `LOOK-laundromat-wide.png` | S13 at B12: the high wide from the back corner, shot through the wild back wall. Milo is in the middle of the floor turning toward the door. Brody is at the table, and the two phones charge on it. |
| `LOOK-floor-hand.png` | S09 at B09: Brody bent over with his right (wristband) hand palm-down over the white floor and the green slide lifted. Nothing under him: no shadow. |
| `LOOK-two-shot.png` | S11 at B10: Milo in the molded chair, Brody sitting on the table (the toy "cross-legged": legs out in a V), the lit drums behind. |
| `LOOK-tries.jpg` | The final rig next to what was tried, all at phone size (360x640). |

Render a LOOK with:
`node render.js <out> 'scenes/ep04/look-laundromat.js:1080x1920@{"tag":"wide"}'`
Run it from `tools/storyboard`. The tags are `wide`, `floor-hand` and `two-shot`. `"cast":true` renders the comparison with shadows, and `"tone":"aces"` the ACES comparison.

## The rig: no light casts a shadow (`laundromatLight`, `LAUND_LOOK`)

The idea: the laundromat is lit from everywhere at once, so nothing in it has a dark side or a shadow. That is the story's safe place, "never dark".

1. **Image-based light from the room itself.** `laundromatEnv` builds a PMREM environment from an emissive box of the laundromat:
   - the 6 x 9 grid of glowing ceiling panels at 2.2, with the gray grid between them
   - white walls at 0.78 and the white floor at 0.8
   - a slightly darker pale band for the machine fronts
   - black panes where the door and the window are

   `scene.environmentIntensity` is 1.0. Light reaches every surface from every side, so the forms keep their volume without any shadow. The glossy plastics mirror the panel grid, which gives the 3D read.
2. **A white hemisphere** (sky `0xffffff`, ground `0xe9e5dc`, intensity 0.42) gives the top-to-bottom form gradient. Tops are a touch brighter than undersides, and the floor bounce is warm.
3. **One soft directional key** (`0xfbfcff`, intensity 0.55) comes from `keyDir [0.25, 1, 0.45]`: from the ceiling, slightly from the front of the shop. It has `castShadow = false` and only models the forms.
4. **`finish()`** sets `castShadow = false` on every light in the scene. It then patches every material with the light-edge mask (see 6).
5. **The tone curve is Neutral** (`THREE.NeutralToneMapping`), with exposure 1.0. The whites stay clean and the toy colours stay saturated.
6. **Bloom only on the panels.**
   - The ceiling panels are `MeshStandardMaterial`, black with emissive `0xf6f8fb` at 3.0.
   - Bloom has strength 0.25, radius 0.4 and threshold 2.2, so only the panels (and the lit drum glass) glow. The white walls and floor sit below the threshold and stay crisp.
   - Post: grain 0.04, vignette 0.1.
7. **The light edge outside.** `lightEdgeMask` patches each material's shader (`p4EdgeMask`):
   - The sidewalk strip is lit flat out to a clean edge at z 5.4 (`LAUND.sidewalk.edge`), with a 0.025 soft band.
   - Everything past the edge renders black.
   - The far backdrops are exempt (`userData.noEdge`).

   The same rig, seen from outside, is the `street-night` sidewalk state (S15).

A shot module uses it like this:

```js
const s = setupStateP4('S13', { beat: 'B12', t });
const L4 = makeLaundromat(s); scene.add(L4);
const lt = laundromatLight(renderer, scene);       // or lightStateP4(renderer, scene, L4, 'laundromat')
// ... pose the figures ...
lt.finish();                                        // last: no shadows, then the edge mask
return shotBake(renderer, scene, camera, W, H, { exposure: LAUND_LOOK.exposure, bloom: LAUND_LOOK.bloom, post: { grain: 0.04, vignette: 0.1 } });
```

Never add a light with `castShadow = true` in here. Never turn on `receiveShadow`/`castShadow` to "ground" a figure either: the missing shadow is the point.

## What was tried (see `LOOK-tries.jpg`)

- **A normal ceiling key with shadows** (`"cast":true`: a shadow-casting directional, the environment at 0.55). It looks like any room:
  - There are dark pools under the table, the chairs and the figures.
  - In the wide, the median luma drops from 215 to 179 and the darkest 5 % from 57 to 33.
  - That dark under things is exactly what the story says isn't there. Rejected.
- **The ACES curve** (the renderer's default for Parts 1-3). It greys the white room:
  - The brightest 5 % fall from 246 to 235.
  - The mean saturation drops from 0.124 to 0.074, so the toys go pastel.
  - Rejected for Neutral.
- **More bloom (a lower threshold).** It hazes the whole white room into fog and the edges go soft. The threshold went up to 2.2, so only the panels bloom.
- **Room and camera:**
  - Several room proportions and camera positions for the wide.
  - The S13 wide is shot from high in the back corner through a wild back wall (`L4.userData.wildBack(true)`, hidden for that setup only). That gets the whole floor, the door and both boys into one vertical frame.

## Luminance (1080x1920, Rec.709 luma 0-255)

| Image | Median | Darkest 5 % | Brightest 5 % | Clipped (>= 250) |
|---|---|---|---|---|
| LOOK-laundromat-wide | 215 | 57 | 246 | 0.9 % (the panels) |
| LOOK-floor-hand | 211 | 97 | 242 | 0 % |
| LOOK-two-shot | 196 | 92 | 241 | 0 % |

**The no-shadow check (REF-floor-no-shadow, S09).**
- The floor right under Milo's soles (row 1150, just below them) reads 239.9-241.5.
- The open floor beside them on the same row reads 238.5-241.5.
- So there is no contact shadow at all (under 1 %). The floor only falls off gently toward the bottom of frame (228 at row 1700), from the hemisphere and the vignette.

**The edge (REF-sidewalk-edge, S15).** The strip is lit flat. Past the line, 25.7 % of the frame is at or below 8: true black, no streetlight and no moon.

## The rules the shots keep here (from the bible and the outline)

- No shadow people, no crowds, no piles of clothes.
- One green slide only: on its side on the line at S15 (`SPOTS_L.slide`).
- Every round glass door is propped open with the drum lit. The one exception is the running dryer (`RUNNING_DRYER`, the top of the back stack): a dryer can't run with its door open. Its rotation is the Q14 switch (`dryerAngleAt(T, q14)`).
- No readable text, no logos. The sign panel on the back wall is blank, and the "OPEN 24 HOURS" overlay is added at step 5.

## Other looks built in this step (REF stills in `../storyboard/`)

- **The propped beam (S05, B08).**
  - The flashlight lies on the TV top, aimed at `PROP_AIM` with a wide spill (angle 1.1, penumbra 0.35). Every vertex of the frozen figure sits within the beam's 50 % core.
  - Its own right arm and shoulder would shadow its head from that low angle. So in this state the figure does not receive shadows (`opts.selfShadow: true` turns the cheat off). It still casts its shadow on the room.
  - This is the same kind of cheat as Part 3's beam touch.
- **The black street through the bare window (S06).** Just the laundromat's wide white glow, far and small at street level. Inside the glow, faintly and in one-point perspective, the set as it is: the floor and the folding table running back, the washers along the left wall and the dryer stacks along the right (seen from across the street), no front-on row of machines (step 3 review fix).
- **The building front (S12).** A dark facade with one window faintly warm (`setAptWindow('lit' | 'dark')`). That window is one bare pane with the living-room opening's proportions (4.0 x 3.5), the same window S06 shows from inside (step 3 review fix: it had a cross of mullions).
- **The dead building corridor (S07).** The only light is the warm spill from the apartment down the entry hall. It is shot through a wild corridor back wall (`apt.userData.corridorWild(true)`).
