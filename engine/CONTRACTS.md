# Engine contracts

How the parts of the engine talk to each other. Change a contract only together with every part that uses it.

## Layout

```
engine/
  cli.ts               npm run video -- <project> <video-id> <stage>   (Node 22 runs .ts directly; no build step)
  core.config.ts       every fixed number from docs/core-rules.md
  lib/                 util, log, proc (run/pool/pyStage/probe), anchors, timeline, project (config merge + resolved.json)
  stages/<stage>.ts    one module per stage: export default async (ctx: Ctx, opts: Opts) => exitCode
  py.py                Python entry: python engine/py.py <stage> <build_dir> [args]  (dispatches to the modules below)
  figures/ sets/ lights/ shots/ post/ render/    the 3D side (browser ES modules + Node drivers)
  audio/ overlays/ qa/ export/                    the Python side (plus post/edit_fx.py for 2D edit effects)
formats/<name>/        rules.md, format.config.ts, template.yaml        (formats/_template/ is the blank pack)
projects/<name>/       project.yaml, bible.md (series), characters/, carry.yaml (tallies, running gags), <video-id>/video.yaml
characters/            the shared character library (<id>.yaml), usable in any project and niche
out/build/<p>/<v>/     build products (gitignored)      out/logs/<p>/<v>/<stage>.log   full logs (gitignored)
cache/                 content-hash caches: tts/ sfx/ music/ shots/ (gitignored; never cleared by the engine)
```

Python: the venv at `cfg.paths.python` (tools/animatic/.venv: kokoro-onnx, sherpa-onnx, numpy, soundfile, Pillow;
there is NO scipy). Models at `cfg.paths.models`. Python modules import each other as packages rooted at `engine/`
(`from audio import tts`), so every Python folder has an `__init__.py`. three.js 0.170.0 is served from
`cfg.paths.three` (tools/storyboard/node_modules/three). Chromium via the preinstalled `playwright` (global; Node
`createRequire` resolves it through NODE_PATH). No other installs.

## Config

`cfg = deepMerge(core.config.ts, formats/<f>/format.config.ts, project.yaml overrides, video.yaml overrides)`.
Objects merge key by key; arrays and values are replaced. Format-only keys (roles, beatMap, buildFail, ...) are
simply added. Code reads numbers from `cfg`, never hard-codes a rule number. A module may keep a default for a
key that is missing, but the key name must be documented in core.config.ts.
`buildFail` is a list in core and in a format; a format keeps core's checks with `[...core.buildFail, ...]`. A check
param written as a string `'cfg.a.b'` is a path read from the merged cfg at check time (see the list of checks and
their params at the end of formats/horror-comedy/format.config.ts).

## video.yaml (the single source of truth for one video)

```yaml
id: ep01
title: Working title
part: 1                       # series part (optional)
format: horror-comedy         # optional, default from project.yaml
aspect: '9:16'                # optional; '16:9' only if the format allows it
overrides: {}                 # config overrides for this video only
cast:                         # key -> character (projects/<p>/characters/ then characters/); role from the format
                              # a key the project lacks (template role keys) replaces the project member with that role;
                              # a missing or [PLACEHOLDER] character is filled from that member
  milo:  { character: milo,  role: hero }
  brody: { character: brody, role: friend, overrides: { headwear: { color: '#2f6fe0' } } }
sets:                         # named set instances used by shots
  apt: { kit: house.living, night: true, params: { door: 0.0, lamp: true } }
marks: { knock1: 'L04@door+0.2' }   # named times usable as anchors
beats:
  - id: B01
    label: hook               # a slot from the format's beat map (free text otherwise)
    lead: 0.03                # optional, seconds before the first line (default cfg.timing.beatLead)
    tail: 0.3                 # optional, silence after the last line (default cfg.timing.beatTail)
    hold: 0                   # optional extra seconds
    min: 0                    # optional minimum beat length
    dur: 1.2                  # a beat with no lines lasts this long
    lines:
      - { id: L01, who: milo, text: "Brody is turning around." }
      - { id: L02, who: brody, text: "Bro.", pause_before: 0.4, fx: wall }   # fx: a named voice effect
      - { id: L03, who: guest, voice: brody, text: "Bro? I'm in here.", fx: wall }   # a copy: who = the speaker (caption style), voice = whose voice it borrows
      # more line keys (engine/audio/lines.py): fit: 2.1 (speed up to cfg.voices.speed.cap to fit, where the format
      # allows), tts: "what Kokoro says", phonemes: "...", lead: (cut a lead-in word), pan, level (dB), whisper, pitch
shots:
  - id: S01
    beats: [B01]              # spans these beats; or from:/to: anchors; else butts against its neighbours
    set: apt                  # a key of sets:, or an inline { kit, night, params }
    light: { rig: night.practical, params: { intensity: 1.0 } }
    camera: { preset: mcu, on: brody, params: { side: 0.3, dist: 1.0, height: 0.0, push: 0.05, handheld: 0.3 } }
    cast:                     # who is in this shot and where (x, z in set units; facing in degrees or a target)
      brody: { at: [0, 0], facing: camera, decal: default, emotion: neutral }
      milo:  { at: [-3, 1], facing: brody }
      # or `spot: <set anchor>` instead of `at` (takes the anchor's x, z and floor height, e.g. spot: road on street)
      # overrides: deep-merged into this character's spec for this shot only (null clears a key), e.g. one foot bare:
      #   brody: { at: [0, 0], overrides: { feet: { colors: ['#2f6fe0', null] } } }   # feet.colors = [right, left]
      # still: true = no idle life (a frozen figure; pair with a `reach` / `pose` at 0)
      # floor: <y> stands the figure at that height; floor: ground drops it onto the first solid surface straight below
      #   (a ray from y = groundFrom, default 10, down through the set). A set with params.ground: true does this for
      #   every cast member given by `at` (outdoor hills, roofs, steps); an explicit floor number still wins.
      # air: true = off the ground on purpose for the whole shot (hanging, dangling); npm run probe and qa `grounded`
      #   then accept it. Any action can carry air: true for its own span; fly, ride and jump count by themselves.
    actions:                  # `at` is seconds from the shot start, or any anchor; `dur` in seconds
      - { who: brody, do: look, target: milo, at: L01, dur: 0.4 }
      - { who: milo, do: startle, at: 'L01@around' }
      - { who: brody, do: walk, to: [2, 0], at: 0.5, speed: 1.4 }
      - { who: brody, do: decal, name: happy, at: L02 }
      - { who: guest, do: reach, target: milo, hand: R, at: 0, rise: 0 }   # arm out at a cast key / anchor / [x,y,z], fingers
        # curled, stopping short. + rise (s, 0 = already there), short (units short of it, 0.4), curl (0..1, 0.7), lean (deg), y
    props:
      - { kind: phone, id: ph, hold: { who: milo, hand: R }, screen: true }
      - { kind: takeoutBox, id: food, attach: brody.handL }   # rides <cast>.handR|handL|head|body without posing the arm;
        # + offset [x,y,z] (in the part's frame), rot [deg x,y,z], scale. A prop with a grip (takeoutBox) hangs from it.
      - { kind: sandal, id: lost, at: [-1, -7], facing: 30, y: 0, params: { color: '#2fb35a', tipped: true } }
    life:                     # background life (outdoor sets; indoor: true for a room): silent townsfolk + animals
      people: 14              # placed in the open ground the camera sees, off the cast and the lens lines, on the real
      chickens: 6             # ground (never under a roof, never in water); + goats dogs cats lambs piglets ducks, near,
      goats: 2                # far, castClear, spread, area, avoid, kids, seed, step, slope (full list: render/life.js)
      crowds: [ { kind: queue, from: [0, 7], to: [0, -18], n: 30, width: 5 }, { kind: gather, at: [0, -4], n: 20 } ]
      cues: [ { at: L04, do: look, target: 'prop:flock' }, { at: L10, do: run, target: [0, -4] } ]
    post: { grade: night, dof: auto, bloom: auto, motionBlur: auto, exposure: 1.25 }
    fx:                       # edit effects applied in the export stage (2D)
      - { do: punch, at: 'L03@door', scale: 1.15, frames: 4 }
      - { do: shake, at: B10, size: big }
      - { do: freeze, at: B17, flash: red, ring: brody }
sfx:      [ { id: door.knock, at: 'L04@door', gain: 0, pan: 0 } ]   # + seed, params, duck: dB|word, room, until, level, align: peak
music:    [ { mood: dread, from: B01, to: B10, level: -20, cut: hard } ]   # + bpm, key, intensity, seed, faint, snap: beat, offset (recorded beds)
ambience: [ { id: room.tone, from: start, to: end, level: -48 } ]  # + pan, duck, fade, seed (full list: engine/audio/mix.py)
silence:  [ { from: B16, to: B17 } ]          # fx + music forced to digital zero
overlays: [ { type: label, text: "SERIES - PART 1", from: S02, to: end } ]
captions:
  marks: { L01: { chunks: ['BRODY IS', 'TURNING', 'AROUND'], colours: { AROUND: danger } } }
cta: { line: L20, card: { goal: '1K', text: 'LIKES = PART 2' } }   # or card: { lines: ['LIKE +', 'SUBSCRIBE'] } (no like goal)
thumb: { shot: S15, at: 0.5, hook: ["DON'T STEP", 'OUTSIDE'], badge: 'PART 4', ring: brody }
```

### Time anchors (engine/lib/anchors.ts)
`start`, `end`, `B03`, `L05`, `S02` (+ `.end`, `.mid`), `L05@door` (first word "door"; `.end` for its end),
`L05#3` (3rd word), any of these `+0.25` / `-0.1`, a mark name, or a number. In global lists (sfx, music,
ambience, silence, overlays) the keys `at`, `from`, `to`, `until` are times and numbers are absolute seconds.
Inside a shot (actions, fx, props, camera, light, set, cast) the keys `at`, `from`, `until` are times and numbers
are seconds from the shot start; `to` there is a destination, never a time. Node resolves every anchor before any
browser or Python code runs: they only ever see seconds (and `<key>_src` holding the original anchor text).

## Build files (out/build/<project>/<video>/)

| file | written by | content |
|---|---|---|
| `resolved.json` | Node, before every stage | `{project, video, format, cfg, cast, timeline, spec, paths}`; `spec` is video.yaml with every time in seconds; each shot gets `start end f0 f1 frames dur beats`; `cast[key] = {character, role, spec}` (the character yaml) |
| `timeline.json` | Node | `{fps, w, h, aspect, duration, frames, estimated, beats[{id,start,end,f0,f1,lines}], lines[{id,beat,who,text,t0,t1,f0,f1,dur,words[{w,t0,t1}],wav}], shots[{id,start,end,f0,f1,frames,beats}], marks}` (seconds are global) |
| `audio/measured.json` | Python audio | `{lines: {L01: {dur, wav, words:[{w,t0,t1}], heard, match, speed, voice, hash}}}` with word times relative to the line start; `wav` relative to the build dir. Node rebuilds the timeline from `dur` and `words`. |
| `audio/lines/<line>.wav` | Python audio | the final line clip (48 kHz, 24-bit), sentences joined with `cfg.timing.sentenceGap`, exactly as mixed |
| `audio/voice.wav` | Python audio (`voicetrack`) | every line placed at its timeline t0 (48 kHz stereo), length = the picture: round(frames / fps × 48000) samples |
| `clips/<shot>.mp4` + `clips/<shot>.tracks.json` | render | the shot at full size, frames = f1 - f0, libx264 crf 14 |
| `preview/<shot>.mp4` | preview | the draft shot (540x960 at cfg.video.preview.fps) |
| `mix/mix.wav`, `mix/stems/{voice,fx,music}.wav`, `mix/cues.json` | Python mix | the mastered mix and its stems; cues.json lists every cue `{id, kind, t, dur, gain, ...}` |
| (mix, detail) | Python mix | mix.wav: 48 kHz 24-bit stereo, the picture's length (as voice.wav). Stems are pre-master. cues.json: `{duration, samples, sr, master{gain_db, limiter_max_gr_db, passes, I, LRA, TP, measured_file}, stem_peaks_dbfs, cues[{id, kind: voice\|sfx\|ambience\|music, stem, t, end, dur, peak_dbfs, gain, pan, duck_db, onset_ms, hard_end, audible_db, audible_band_hz, audible_at_s, at_src, seed, note, ...}], lines[{line, who, t0, t1, voice_rms_db, music_rms_db, music_under_voice_db, fx_under_voice_db, faint_only}], music_beats, silences[{from, to, fx_music_max, mix_peak_dbfs}], hard_cuts[{t, id, stem, fade_ms}], errors, music_under_voice_range_db}` |
| `audio/report.json` | Python audio | per line `{id, beat, who, text, cached, dur, words, speed, voice, match, heard, notes, levels}` + `errors, rendered, cached, tts_renders, seconds` (for the audio summary and QA) |
| `edit/picture.mp4` | Python export | clips joined, 2D edit fx, overlays and captions, no sound |
| `edit/layout.json` | Python export | `{fps, frames, size, safe, boxes[{name, kind: caption\|sfx_caption\|overlay\|endcard\|tracked\|ring, group, frames:[f0,f1] inclusive, box, settled, colours?}], fx{punches, shakes, silences, freeze, freeze_cfg, cta_frame}}` (QA's layout checks) |
| `edit/captions.json` | Python export | `{fps, captions[{line, who, beat, text, words, style, colours, italic, f0, f1, word_f, early, late, short, size, pos, why, cta, cut_end?, pop_offset, t_word}], problems, notes, overlays[{name, type, f0, f1, values?, start?}]}` |
| `edit/export.json` | Python export | `{final, mb, audio, frames, frames_out, fps (measured export speed), seconds, sheet, captions, problems, notes, fails}` |
| `carry.json` | Node export/qa | `projects/<p>/carry.yaml` as JSON (Python has no YAML), `{}` when there is none |
| `thumb/still.png`, `thumb/still.tracks.json`, `thumb/thumb.json` | Node thumb / Python thumb | the 3D still from `thumb:`, its tracks (`{"<cast>.face": box, ...}` for that frame), the thumbnail's boxes and checks |
| `qa/qa.json` | Python qa | `{summary{verdict, pass, fail, skip, total}, results[{id, check, source: core\|buildFail, rule, params, status: pass\|fail\|skip, measured, details, seconds}]}` (engine/qa/README.md) |

Deliverables (committed): `projects/<p>/<v>/` gets `BEAT_SHEET.md`, `SCRIPT.md`, `SHOTS.md` (generated, never
hand-edited), `preview/contact-sheet.jpg` + `preview/preview.mp4`, `final/<p>-<v>.mp4` + `final/qa-report.md` +
`final/keyframes.jpg`, `thumb/thumbnail.jpg` + `thumb/thumbnail-previews.png`.

### tracks.json (one per rendered clip)
```json
{ "shot": "S01", "fps": 30, "w": 1080, "h": 1920, "frames": 52,
  "objects": { "brody.head": [[x0,y0,x1,y1] | null, ...], "brody.face": [...], "brody.features": [...], "brody.body": [...], "brody.hands": [...],
               "prop:ph": [...], "anchor:<name>": [[x, y] | null, ...] } }
```
Boxes are screen pixels at the export size, one entry per frame (null when off screen). The overlays use them for
name tags and tracked text; QA uses them for keep-clear and gap checks.

## The 3D side

Browser modules (plain ES modules, `.js`, served over a local HTTP server with an import map for `three` and
`three/addons/`). The renderer page builds a shot from a JSON job and exposes `window.__frame(i)`: a pure
function of the frame index (local time `t = i / fps`), returning the encoded frame plus that frame's tracks.

Registries (names used in video.yaml; each module exports a `REGISTRY` object keyed by these names):
- figures/decals: `default blink happy sad angry scared deadpan shocked`
- figures/motion (`do:` in actions): `idle breathe tremble blink look turn startle walk run jump fall sit stand ride wave point facepalm shrug dance emote decal pose reach hold appear vanish grow wings fly roll` (fall: dir, dur, lift = how far the root rises as it tips, so a round body lands on the ground, not in it)
  (ride: `on: <cast>` sits in that cast member's saddle (a beast) or on its root, `on: <cast>.head` rides its head (a pet on a hat);
  + offset [x,y,z] in the mount's frame, yaw (deg), `pose: false` keeps a carried creature's own pose. Riders follow their
  mount through fly and roll. appear: pops in at `at` (scale 0 -> 1, dur 0.28, hidden before). vanish: shrinks away (dur 0 =
  cut). grow: `to` scale over dur. wings: `to` spread 0..1, `flap` beats/s (0 = hold), hold. fly: `to` or `path: [[x,y,z]...]`
  from where it is now (set the cast `floor` to start in the air), dur or speed, ease, face, bank, pitch, flap, lift. roll:
  a barrel roll, turns, dur, dir, centre)
  (dance takes `name: loop1|loop2|loop3`; emote takes `emotion: fear|excitement|sadness|anger|smugness|neutral`; every move takes `ease`, `anticipation`, `overshoot`)
- sets (`kit:`): `house.living house.bedroom house.kitchen house.hallway school.classroom school.hallway school.cafeteria store laundromat street park forest terrain obby ruins village.square village.gate village.meadow village.tower tower.floor` (each takes `night: true|false` and `params`; the params of each kit are in the comment above it in sets/kits.js)
  - every room kit: `props: [{ kind, at: [x, z], facing, y, params, name }]` (a name is a `hide:` key), `hide: [names]`,
    `open: { <door name>: 0..1 }`, `openings: { <door name>: { peephole, mailSlot, color, ... } }`. Each door named N
    gives anchors `N` (2.2 inside), `N_sill`, `N_out` (1.4 outside).
  - `house.hallway` params.doors replaces its default doors: `[{ wall: back|left|right, at, kind: entry|interior|closet,
    name, open, peephole: true|'eye'|<height>, mailSlot: true|<height>, color, w, h }]` (the first entry door is the main one).
  - `ruins` (outdoor, day or night): concrete husks with dark window holes, rubble, a rust wreck, barriers, a torn chain
    fence, dead trees, dead streetlights, a fire barrel, a far wall with towers, a hazy skyline and smoke plumes. Params
    `car` `fence` `wall` `smoke` `barrel` `rubble` (false = leave out), `fire` (default: on at night; a 'fire' practical),
    `ring` (true | [x, z]: a lampRing safe zone, with `ringR` `ringOn` `ringGap`; its 'lamp' practical sits at the camera-side
    lamp). Anchors `center road across wreck barrier fence gap barrel rubble wall spot_l spot_r` (+ `ring`).
  - `village.tower` (outdoor): the Great Tower on its hill (params towerH, open, beacon, clouds, flags, hill), six flagpoles,
    chutes into hay, the town far below. Anchors `tower door warden path crowd flags flag_0..5 ledge ledge_y top center
    spot_l spot_r chute_l chute_r town`. `village.square` params.statue (the founders' statue) and params.greatTower.
  - `tower.floor` (indoor): one round floor inside the Great Tower; params r (17, chamber 13), h (34, chamber 26: open
    to the dark above, with course bands and upper slit windows), play (13: where trap pieces stand, independent of r),
    wallH (ivy wall height), beamY (logs beam height), trap (`stairs tip fold ladder ivy logs
    bridge door chamber`, each with its own params: tip, fold, up, ivy, swing [..], gone, open, turn, lit, glow), stairs
    (`up down none`), sun, quitAt, chuteAt. Anchors `center stair_foot stair_top quit chute window` plus the trap's
    (e.g. `wheel_l wheel_r door landing`, `beacon door2 names doorway`, `log_start pillar log_far`, `bridge_a bridge_mid bridge_b`).
  - `laundromat`: params lights (false = all off), door, breaker, machines, running, street, strip, lampK, colors. Anchors
    `center door door_sill door_out outside edge breaker breaker_box table chair1 chair2 dryers washers window aisle_l
    aisle_r spot_l spot_r`; dressing names washer1..6 dryers1..3 table chair1 chair2 breaker.
- props (sets/props.js, also `props:` in a shot): door (+ peephole, mailSlot, slats), glassDoor, washer, dryer
  (stack), foldingTable, plasticChair, breakerBox (`on`), takeoutBox, sandal (`color`, `tipped`), phone (`screen`), barrier (`len`), chainFence (`len`, `h`,
  `torn`), deadTree (`scale`, `seed`), rubble (`scale`, `seed`, `n`, `r`), fireBarrel (`on`), wreck (`color`), lampRing
  (`r`, `n`, `on`, `gap`: a ring of lamp posts and cable, a safe zone), radio (`on`: a hand radio with an amber dial; `hold:`), sock (`color`, `cuff`, `size`: one toy sock that dangles from a `hold:`), ...
- village props (sets/props-village.js): egg (`crack open tip` keyable), nest, hill, watchtower (bell `swing`), villageGate (`open`),
  campfire (`on` 0..1), cocoon (`close open glow`), shards (`burst`; place on the ground, `y0` = where they start), glowBurst
  (`k`, faces the lens), feastTable (`eaten`), clothesline (`eaten`), stick, basket, bell (`swing`).
- tower props (sets/props-tower.js): greatTower (`open lit`), flagpole (`raise`), hayPile, founderStatue, roundDoor (`open
  turn`; wheels at x +-(r + 2.2)), doorCarving, notchMarks (`n`), beacon (`lit`), swingLog (`swing`; `drop` = log centre
  height, `hang` = rope length), plankBridge (`gone`), handholdWall (`ivy`), ropeLadder (`up`), quitRope, tipFloor (`tip`),
  foldStairs (`fold`), chuteMouth, smallDoor (`glow`), sunbeam, staff, horn and torch (`lit`; `hold:`), stool, woodBench (seat 1.9).
- sci-fi props (sets/props-scifi.js): skyMoon (`r color halo glow lit craters seed`; faces the lens, ignores fog: place it
  200-320 out and high; key `lit` 1 -> 0.15 -> 1 for a blink), handLantern (`on color k lit`; a light source under
  night.exterior; `attach: <cast>.handR`).
- impact props (sets/props-impact.js): newStar (`r color rays twinkle`; key `lit`, `r`; faces the lens), meteor (`r heat
  glow tail dir spin color fire seed fog`; keys `heat glow tail`: a lumpy rock with lit cracks, a halo and a tail), birdFlock
  (`n r color size speed rise leaveAt dir seed`: circling birds that all fly off at `leaveAt` seconds), observatory (`r h wall
  dome trim door slit scope lit aim: [az, el]`), mountain (`r h top color rock snow path pathColor haze hazeColor seed`: a
  big green mountain with a zigzag path toward +z, matte and fog-free with its own baked haze), river (`len w color bank
  bankW`; marked water: nothing stands in it), stoneBridge (`len w rise span color cap wall`), cart (`color wheel load:
  hay|crates|sacks|none wheelOff`; key `eaten`), barn (`w d h wall trim roof open hay`; key `open`; doorway toward +z,
  `userData.door`), bucket (`color water steam`; key `steam`: wisps rise off the water), cupShelf (`cups wood shake`; key
  `shake`: every cup chatters and hops; back at z 0, faces +z, shelves at y 1.0 and 2.3), rope (`from to sag r color`:
  world points; place at [0, 0], facing 0).
- a prop may set `userData.tick(t)` (t = shot seconds); the runtime calls it every frame (twinkle, spin, flocks). Groups
  marked `userData.dynamic = true` stay out of the static set merge (keeps vertex colours and moving parts).
- `village.square` / `village.gate` params.mountain: true | { at: [x, z], r, h, top, snow, lit, aim } (the observatory
  mountain; anchors mountain_top, observatory, path_foot); `village.gate` params.river: true | { z (-28), w (12) } (river
  + stone bridge on the road; anchors bridge, bridge_near, bridge_far).
- critters (`special: critter`, params.kind): the existing kinds plus `snail` (eye stalks, a spiral shell; colors
  color/color2 shell/color3 spiral), `goat` (horns, beard, hooves) and `chicken` (comb, wattle, fan tail). Hair styles
  add `pigtails`. Accessories add `chain` (chain of office) and `whistle` (characters/README.md).
- shot props take `keys: [{ at, dur, ease, pos, y, rot, facing, scale, show, arc, spin, pose: {...} }]` (applied in order;
  numbers in `pose` blend, others switch when the key ends) and `from` / `until` (shown only between). Camera params take
  `keys: [{ at, dur, ease, pos, look, lens }]`; `follow` takes `offset: [x,y,z]` (world) and `aim: [x,y,z]` (from the subject).
- lights (`rig:`): `night.phone night.flashlight night.practical night.moon night.exterior day.exterior day.interior school.fluorescent sunset neon laundromat night.blackout dusk.ash`
  (`day.exterior` and `sunset` take `params.shadow`: the half-size of the sun's shadow area, default 22; 40-60 for wide
  shots full of background life, so far figures still cast shadows. `day.exterior` takes `params.key`: the sun's offset.)
  (`night.exterior`: the storybook night outdoors: a star sky that turns with the camera, cool moonlight as the key, a blue
  fill so faces read, horizon-coloured fog, warm point lights at the set's lit practicals and at carried lights such as
  handLantern; params intensity, key [x,y,z], side, fill, warm, stars, haze, flare. Village kits at night light 70% of
  the cottage windows (`params.lit` 0..1) and drop the daytime clouds (`params.clouds: true` keeps them))
  (`dusk.ash`: a low amber sun about 60 deg off the lens through haze fog, a grey-teal sky fill and a warm rim; params
  intensity, side (+1/-1), haze, fill, key [x,y,z])
  (`laundromat` + params.off: true = `night.blackout`: black but a faint cold glow through the set's glass; params
  intensity, fill, glow [x,y,z], at [x,y,z], color)
- shots (`preset:`): `xcu cu mcu medium two-shot ots wide insert low-pov overhead follow walk-with orbit freeze`
- post grades (`grade:`): `neutral night dread goofy sad hype chill suspense sunset neon ash`
- NEW SERIES sheets: `node engine/render/samples.ts series <project>` renders the cast line-up and the set views from
  project.yaml's `cast` and `lineup:` block into projects/<p>/preview/ (see seriesSheets in engine/render/samples.ts).
  A view takes `t` (the moment to show, seconds), `life:`, and cast `floor` / `groundFrom`. `VIEWS=a,b` renders only
  those views (no line-up); `CLIP=6` also writes a 6 s draft MP4 of each view (540x960, 15 fps) to check motion.

## The Python side

`python engine/py.py <stage> <build_dir>` reads `<build_dir>/resolved.json`. Stages: `audio` (render, clean and
align every line, write measured.json), `voicetrack`, `mix`, `export`, `qa`, `thumb`. Lines starting with `@@ `
on stdout are progress notes shown on the terminal; everything else goes to the log. Exit 0 = pass, 1 = checks
failed, anything else = crash.

Registries:
- voice fx: `cfg.voices.fx` names (wall, phone, device, + whisper/pitch where a format allows them)
- SFX library ids (`sfx[].id`): dotted families, e.g. `hit.light hit.heavy hit.thud hit.slam step.wood step.tile step.grass step.concrete jump land boing bwomp slide.whistle record.scratch pop squeak womp ui.ding ui.notify ui.tap ui.buzz ui.cha-ching ui.error whoosh.short whoosh.long swish heartbeat sting.horror sting.comedy sting.sad sting.hype riser door.knock door.creak door.slam door.latch lights.on room.tone hvac fridge.hum crowd.murmur birds rain wind.ash scanner.chirp siren.far radio.static egg.crack egg.hatch crowd.laugh crowd.cheer crowd.gasp wing.flap bell.big sparkle chomp sneeze fire.catch fire.roar horn rumble cups.rattle goat.bleat chicken.cluck dog.bark flock.takeoff wood.crack`
- music moods (`music[].mood`): `dread goofy sad hype chill suspense`, or a format mood from `cfg.music.moods` (its `bed` is one of these; its `level` and `stop: dead|freeze` are the defaults)
- recorded beds (`file:<name>`, as a mood or a format mood's `bed`): `engine/audio/beds/<name>.json` + its audio file, played at their own speed and pitch, looped seamlessly (`loopStart`/`loopEnd`); `story-bg` is the creator's background track
- demos of every mood and SFX id: engine/samples/audio/ (README says what plays when)
- overlays (`overlays[].type`): `label tally counter readout progress stamp corner_pop sfx_caption name_tag chat list tracked_text reveal end_card` (spoken captions come from the lines automatically)
- build-fail checks (format.config.ts `buildFail[].check`): see engine/qa/README.md

## Stages

| stage | does | reads | writes |
|---|---|---|---|
| audio | render + measure every line (cached by voice+speed+text+fx), align words, rebuild the timeline, write the voice track and the generated docs, print the beat sheet (only beats that moved > 0.3 s are flagged) | video.yaml | audio/*, timeline.json, BEAT_SHEET.md, SCRIPT.md, SHOTS.md |
| preview | every shot at 540x960 (draft quality, cfg.video.preview.fps) + a labelled contact sheet + preview.mp4 with the voice track | timeline | preview/, projects/.../preview/ |
| render | full-quality clips, only shots whose content hash changed; parallel workers | timeline | clips/ |
| mix | voices + SFX + music + ambience, ducking, silences, master | audio, cues | mix/ |
| export | join clips, 2D edit fx (punch, shake, freeze), overlays, captions, encode with the mix (Part G) | clips, mix | edit/, final/ |
| qa | core checks + the format's build-fail rules, report | everything | qa/, final/qa-report.md |
| probe (`npm run probe`) | not a stage: poses every shot (each 3rd frame) without drawing and measures each cast member's and each background-life figure's (`life:<key>`) gap to the solid surface below, and names the surface (`on`); floats with no fly/jump/ride/air reason and sinks are listed. Run it after the last shot change, before qa (`grounded` fails on a stale report). `--only` merges into the report | timeline | probe/ground.json |
| thumb | a 3D still from `thumb:` + hook text, badge, ring + feed-size previews | thumb | thumb/ |

Caching: TTS lines, SFX, music beds and shot clips are cached in `cache/<kind>/<hash>.*` where the hash covers
every input (text, voice, speed, fx / synth params / the resolved shot job, the size, the quality and the hash of
the engine code that makes it). Unchanged parts rebuild in seconds. The engine never clears a cache.

## Blender (experimental)
`node engine/blender/export.ts <project> <video> S12 S10@1.5 ...` writes `out/blender/<project>/<video>/<shot>@<t>.glb`
(the frame posed exactly as the renderer poses it: geometry, materials with clearcoat and emission, face-decal textures,
the shot camera, sun/spot/point lights) plus a `.json` sidecar with what glTF cannot carry (hemisphere and ambient
light, background, fog, exposure, the camera's lens). It sits outside ENGINE_3D_DIRS, so it never invalidates the clip
cache. Blender renders the file; the engine still owns every pose, camera and timing.
`blender -b -P engine/blender/render.py -- <shot@t.glb> [out.png] [--engine cycles|eevee] [--samples N] [--gpu]`
(or `python engine/blender/render.py ...` with the `bpy` module) renders it: the hemisphere light becomes the world
light, the sky card the camera background, the linear fog is mixed into every material by camera distance, the
exposure is the engine's. Give it an `.exr` output to keep the linear light for the next step.
`node engine/blender/composite.ts <project> <video> S12@2.55 ...` runs that `.exr` through the engine's own post chain
(depth of field, bloom, ACES, lift/gamma/gain, saturation, contrast, vignette, grain): it loads the shot job and swaps
only the beauty pass for the Blender image, so the look stays the engine's. Writes `<shot>@<t>.final.png`.
Whole shots: `export.ts <project> <video> --anim S08` records every frame at the render fps (`--draft` at the preview
fps; `--probe` only reports) and writes `<shot>.anim.glb` plus `<shot>.anim.json` with per-frame tracks: world matrices of
everything that moves, visibility, face-decal swaps (with a hidden proxy per decal so every one is in the file), light
strengths and colours, materials that flicker, the lens, and point sprites (dust motes) with their drift and colour.
`render.py <shot>.anim.glb [--frames a-b] [--blur] [--blend f.blend]` keys all of it and renders
`<shot>.anim.frames/0000.exr ...` (frames already there are kept, so a stopped render resumes); sprites become tiny
glowing spheres the size three draws them; `--blur` turns on motion blur on the frames where the engine blurs.
`composite.ts <project> <video> --anim S08` runs every frame through the engine's post and encodes `<shot>.blender.mp4`.
Not reproduced yet: the environment-map fill (Blender is a little darker).
