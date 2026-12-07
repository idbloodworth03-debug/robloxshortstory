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

## video.yaml (the single source of truth for one video)

```yaml
id: ep01
title: Working title
part: 1                       # series part (optional)
format: horror-comedy         # optional, default from project.yaml
aspect: '9:16'                # optional; '16:9' only if the format allows it
overrides: {}                 # config overrides for this video only
cast:                         # key -> character (projects/<p>/characters/ then characters/); role from the format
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
shots:
  - id: S01
    beats: [B01]              # spans these beats; or from:/to: anchors; else butts against its neighbours
    set: apt                  # a key of sets:, or an inline { kit, night, params }
    light: { rig: night.practical, params: { intensity: 1.0 } }
    camera: { preset: mcu, on: brody, params: { side: 0.3, dist: 1.0, height: 0.0, push: 0.05, handheld: 0.3 } }
    cast:                     # who is in this shot and where (x, z in set units; facing in degrees or a target)
      brody: { at: [0, 0], facing: camera, decal: default, emotion: neutral }
      milo:  { at: [-3, 1], facing: brody }
    actions:                  # `at` is seconds from the shot start, or any anchor; `dur` in seconds
      - { who: brody, do: look, target: milo, at: L01, dur: 0.4 }
      - { who: milo, do: startle, at: 'L01@around' }
      - { who: brody, do: walk, to: [2, 0], at: 0.5, speed: 1.4 }
      - { who: brody, do: decal, name: happy, at: L02 }
    props:
      - { kind: phone, id: ph, hold: { who: milo, hand: R }, screen: true }
    post: { grade: night, dof: auto, bloom: auto, motionBlur: auto, exposure: 1.25 }
    fx:                       # edit effects applied in the export stage (2D)
      - { do: punch, at: 'L03@door', scale: 1.15, frames: 4 }
      - { do: shake, at: B10, size: big }
      - { do: freeze, at: B17, flash: red, ring: brody }
sfx:      [ { id: door.knock, at: 'L04@door', gain: 0, pan: 0 } ]
music:    [ { mood: dread, from: B01, to: B10, level: -20, cut: hard } ]
ambience: [ { id: room.tone, from: start, to: end, level: -48 } ]
silence:  [ { from: B16, to: B17 } ]          # fx + music forced to digital zero
overlays: [ { type: label, text: "SERIES - PART 1", from: S02, to: end } ]
captions:
  marks: { L01: { chunks: ['BRODY IS', 'TURNING', 'AROUND'], colours: { AROUND: danger } } }
cta: { line: L20, card: { goal: '1K', text: 'LIKES = PART 2' } }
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
| `audio/voice.wav` | Python audio (`voicetrack`) | every line placed at its timeline t0 (48 kHz stereo), length = timeline duration |
| `clips/<shot>.mp4` + `clips/<shot>.tracks.json` | render | the shot at full size, frames = f1 - f0, libx264 crf 14 |
| `preview/<shot>.mp4` | preview | the draft shot (540x960 at cfg.video.preview.fps) |
| `mix/mix.wav`, `mix/stems/{voice,fx,music}.wav`, `mix/cues.json` | Python mix | the mastered mix and its stems; cues.json lists every cue `{id, kind, t, dur, gain, ...}` |
| `edit/picture.mp4` | Python export | clips joined, 2D edit fx, overlays and captions, no sound |
| `qa/qa.json` | Python qa | `{ok, checks:[{id, ok, measured, limit, note}]}` |

Deliverables (committed): `projects/<p>/<v>/` gets `BEAT_SHEET.md`, `SCRIPT.md`, `SHOTS.md` (generated, never
hand-edited), `preview/contact-sheet.jpg` + `preview/preview.mp4`, `final/<p>-<v>.mp4` + `final/qa-report.md` +
`final/keyframes.jpg`, `thumb/thumbnail.jpg` + `thumb/thumbnail-previews.png`.

### tracks.json (one per rendered clip)
```json
{ "shot": "S01", "fps": 30, "w": 1080, "h": 1920, "frames": 52,
  "objects": { "brody.head": [[x0,y0,x1,y1] | null, ...], "brody.face": [...], "brody.body": [...], "brody.hands": [...],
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
- figures/motion (`do:` in actions): `idle breathe tremble blink look turn startle walk run jump fall sit stand wave point facepalm shrug dance emote decal pose hold`
  (dance takes `name: loop1|loop2|loop3`; emote takes `emotion: fear|excitement|sadness|anger|smugness|neutral`; every move takes `ease`, `anticipation`, `overshoot`)
- sets (`kit:`): `house.living house.bedroom house.kitchen house.hallway school.classroom school.hallway school.cafeteria store street park forest terrain obby` (each takes `night: true|false` and `params`)
- lights (`rig:`): `night.phone night.flashlight night.practical night.moon day.exterior day.interior school.fluorescent sunset neon`
- shots (`preset:`): `xcu cu mcu medium two-shot ots wide insert low-pov overhead follow walk-with orbit freeze`
- post grades (`grade:`): `neutral night dread goofy sad hype chill suspense sunset neon`

## The Python side

`python engine/py.py <stage> <build_dir>` reads `<build_dir>/resolved.json`. Stages: `audio` (render, clean and
align every line, write measured.json), `voicetrack`, `mix`, `export`, `qa`, `thumb`. Lines starting with `@@ `
on stdout are progress notes shown on the terminal; everything else goes to the log. Exit 0 = pass, 1 = checks
failed, anything else = crash.

Registries:
- voice fx: `cfg.voices.fx` names (wall, phone, device, + whisper/pitch where a format allows them)
- SFX library ids (`sfx[].id`): dotted families, e.g. `hit.light hit.heavy hit.thud hit.slam step.wood step.tile step.grass step.concrete jump land boing bwomp slide.whistle record.scratch pop squeak womp ui.ding ui.notify ui.tap ui.buzz ui.cha-ching ui.error whoosh.short whoosh.long swish heartbeat sting.horror sting.comedy sting.sad sting.hype riser door.knock door.creak door.slam door.latch room.tone hvac fridge.hum crowd.murmur birds rain`
- music moods (`music[].mood`): `dread goofy sad hype chill suspense`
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
| thumb | a 3D still from `thumb:` + hook text, badge, ring + feed-size previews | thumb | thumb/ |

Caching: TTS lines, SFX, music beds and shot clips are cached in `cache/<kind>/<hash>.*` where the hash covers
every input (text, voice, speed, fx / synth params / the resolved shot job, the size, the quality and the hash of
the engine code that makes it). Unchanged parts rebuild in seconds. The engine never clears a cache.
