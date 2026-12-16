# Character library

One YAML file per character (`characters/<id>.yaml`), usable in any project and niche. A project can keep its own
characters in `projects/<p>/characters/<id>.yaml` (found first). A video's `cast:` maps a key to a character and may
override any field for that video (`overrides: { headwear: { color: '#2f6fe0' } }`).

The figure is built by `engine/figures/figure.js` (B3 standard figure: cylindrical head with a printed face decal,
block torso and limbs, glossy rounded plastic). Every field is optional except `id`; missing fields fall back to the
defaults in brackets. Colours are hex strings. Never use the default-avatar colour set (yellow head + blue torso +
green legs), a classic smiley, claw hands, head studs, brands, logos or text on clothing.

| characters | look |
|---|---|
| `milo` `brody` `mom` `guest` | the series cast, the same look as the Parts 1-4 storyboards |
| `jun` | a generic kid: backwards cap, striped tee, shorts, backpack |
| `teacher` | a generic adult teacher: bun, square glasses, collar blouse, skirt, lanyard |

## Schema

```yaml
id: milo                      # file name without .yaml
name: Milo                    # display name (name tags)
lock: >-                      # B4: the 35-60 word look lock (what never changes); used by people, not by code
  A young adult man as a blocky toy figure ...
build: { height: 1.0, width: 1.0 }   # scale, each clamped to cfg.figure.scale [0.85, 1.15]
skin: '#c8925f'               # head and hands (and any bare limb)
face:                         # the printed decal (engine/figures/decals.js); fractions of the 1024x512 decal canvas
  eyes:  { shape: oval|half|round|dot, rx: 0.03, ry: 0.11, size: 1.0, spacing: 0.0875, y: 0.445, catchlight: true }
  brows: { style: flat|worried|angry|arched|none, gap: 0.2, len: 0.085, thickness: 0.028, tilt: 0.03, lift: 0 }
  mouth: { style: line|smile|frown|smirk|o|open|grin|big-grin, width: 0.07, y: 0.74, stroke: 0.03 }
  extras: [blush, freckles, lashes, tired]
  colors: { blush, freckles, tongue, mouth }
  ink: '#111111'
hair: { style: messy|short|spiky|curly|bun|long|buzz|side-part|afro-puff|pigtails|none, color: '#141414', side: L|R }  # side: side-part
headwear: { type: beanie|cap|backwards-cap|bucket|hood|headband|headphones|visor-helmet|none, color: '#d04030',
            rib: '#...', brim: '#...', cups: '#...',            # rib: beanie ribs, brim: cap brim, cups: headphones
            visor: '#0b0c0f', glow: '#8ff3ff', glowK: 3 }        # visor-helmet: a matte shell, a black glossy visor over the
                              # face (hides the hair), glow = one small round brow lamp; pair it with `decals: []`
torso:
  color: '#5a6270'
  material: plastic|fabric    # fabric = knit (B3 roughness 0.55-0.75)
  print: { type: plain|stripe|two-tone|pocket|hoodie|cardigan|collar|shape, color: '#f2f2f2', ... }
         # stripe: count, width, y   two-tone: split   hoodie: pocket, strings, drawstrings
         # shape: shape (circle|star|heart|bolt|triangle|blob), color, color2, size, y  (a blank graphic, never text)
arms: { sleeves: long|short|none, color: '#...', cuffs: '#...' }  # sleeve colour defaults to the torso colour
legs: { type: pants|shorts|skirt, color: '#30343c', length: 1.15, denim: false, tights: '#...', skirtColor: '#...' }
feet: { type: shoes|sneakers|boots|sandals|socks|barefoot, color: '#f2f2f2', colors: [right, left], types: [right, left], sole: '#...' }   # a null colour = that foot bare
accessories:                  # side: R (default, the character's right) or L
  - { type: glasses, color: '#111111', shape: round|square }
  - { type: backpack, color: '#2f7be0', color2: '#...', straps: '#...' }
  - { type: wristband|watch, color: '#...', side: R }
  - { type: shoulder-bag, color: '#b98a55', strap: '#...', side: L }
  - { type: scarf, color: '#...', side: R }
  - { type: lanyard, color: '#d84a3a', card: '#f4f4f0' }       # a blank card
  - { type: goggles, color: '#...', lens: '#c87a3a', strap: '#2a2622', lift: 0.36 }   # pushed up on the forehead (lift above the eyes)
  - { type: chain, color: '#d8b04a', links: 13, dip: 0.95, gem: '#c8402a' }   # a chain of office: links over the shoulders, a medallion
  - { type: whistle, color: '#5a3a22', metal: '#c8ccd4' }   # a whistle on a cord round the neck
decals: [default, blink, happy, sad, angry, scared, deadpan, shocked]   # the allowed expressions (a locked set);
                              # missing or empty = all eight; asking for one not listed shows `default`
special: late-guest           # optional: a non-standard figure from engine/figures/specials.js (then `params:`)
params: {}                    # options for the special figure
voice: { kokoro: am_adam, speed: 1.09, tempo: 1.0, fx: wall, pan: 0, level: 0 }
       # kokoro: a Kokoro v1.0 voice id; speed: base speed; tempo: a pitch-kept speed-up after the render (1.45 = 45%
       # faster; for fast formats this stays clearer than a Kokoro speed over about 1.3); fx: a named voice effect (cfg.voices.fx) or an ffmpeg
       # filter string (optional); pan: -1..1; level: dB trim (optional)
```

## Notes

- The figure faces +z; the character's right side is -x (screen left when facing the camera).
- A decal swap is a whole-decal swap on one frame (`do: decal, name: happy` in a shot's actions).
- `special:` figures follow the same rig names (root, body, head, arms, legs) so every motion works on them, but
  they have no face decal (the Late Guest's peephole "blinks" instead).
- Voices live here so a character sounds the same in every video; the audio stage reads `voice:`.
