# QA stage

```
npm run video -- <project> <video-id> qa
```

`engine/stages/qa.ts` writes `out/build/<p>/<v>/carry.json` (from `projects/<p>/carry.yaml`) and runs
`engine/qa/stage.py`. That runs the core checks below, then every rule in `cfg.buildFail`
(core.config.ts plus the format's own rules). It writes:

- `out/build/<p>/<v>/qa/qa.json`: every result with its measurement and details.
- `projects/<p>/<v>/final/qa-report.md`: the same as a table, failures first.

The terminal shows one PASS/FAIL line per check; the stage log has every measurement.

Each check returns one of three results:

- **pass**
- **fail**
- **skip**: an input is missing (for example, the mix or export stage has not run) or a `cfg.` path in the rule's params is not set.

A skip is not a pass: the stage passes only when every result passes. A rule that does not apply to the video
(no threat in the cast, no silence windows) passes and says so.

A rule is `{ id, check, params, message }`. A string param such as `'cfg.pace.beats'` is read from the merged config. Every
threshold comes from cfg, never from the code. When a format's rule names a check that is also a core check
(`music_under_voice`), the format's rule runs it with its own params and the core copy is dropped.

## Inputs

| File | From |
|---|---|
| `resolved.json`, `timeline.json` | Node CLI |
| `final/<project>-<video>.mp4`, `edit/picture.mp4`, `edit/layout.json`, `edit/captions.json` | export |
| `mix/mix.wav`, `mix/stems/{voice,fx,music}.wav`, `mix/cues.json` | mix |
| `audio/measured.json` | audio |
| `clips/<shot>.tracks.json` | render |
| `probe/ground.json` | `npm run probe` |
| `carry.json` | qa.ts / export.ts |

## Core checks (every video)

| id | What it measures | Pass when | Config |
|---|---|---|---|
| `frames` | ffprobe frame count and stream durations of the final MP4 and `edit/picture.mp4` | exactly `timeline.frames` frames; video length within half a frame of frames/fps; audio within one frame of the video | `timeline` |
| `encode` | ffprobe of the final MP4. It also reads the x264 options string from the stream, the AAC packet sizes per whole second and the top-level MP4 boxes. | h264 High, `pixFmt`, export size, `fps/1`, bt709 primaries/transfer/matrix, tv range. AAC with the asked rate, channels and sample rate. The busiest whole second within `qa.audioKbpsTol` of the asked bit rate: the native AAC encoder is ABR and spends less on quiet passages, so the busiest second is the one held to the asked rate, as ep04 held its continuous beds. x264 `crf`, `vbv_maxrate` and `vbv_bufsize` as asked. moov before mdat (+faststart). | `export.video`, `export.audio`, `qa.audioKbpsTol` |
| `size` | file size (1e6 bytes = 1 MB) | under `export.maxMB` | `export.maxMB` |
| `av-sync` | The MP4's decoded audio against `mix/mix.wav`. Cross-correlation of `qa.avWindow` s windows, searched over +-`qa.avSearchMs`, at the loudest window in each of `qa.avSyncPoints` equal stretches. | every lag within `qa.syncFrames` frames (in samples) | `qa.avSyncPoints`, `qa.avWindow`, `qa.avSearchMs`, `qa.syncFrames` |
| `loudness-mix` | ffmpeg `ebur128=peak=true` (integrated loudness, LRA, true peak) and the `loudnorm` JSON on mix.wav | I within `mix.lufsTol` of `mix.lufs` (plus 0.05 LU for the meter's 0.1 LU display step); true peak at or under `mix.truePeakWav` (plus 0.05) | `mix.lufs`, `mix.lufsTol`, `mix.truePeakWav` |
| `loudness-mp4` | the same on the final MP4; the true peak is the higher of ebur128's and loudnorm's | I within `qa.mp4LufsTol`; true peak at or under `mix.truePeakMp4` | `qa.mp4LufsTol`, `mix.truePeakMp4` |
| `silence` | Each `silence:` window of video.yaml, from `sound.hardCutFadeMs` after its start: the peak of the fx and music stems, and the peak of the mix. | fx and music exactly 0; mix below `qa.silence.mixBelowDb` dBFS | `qa.silence`, `sound.hardCutFadeMs` |
| `sii` | Extended SII per line: the voice stem against the fx + music stems, 32 ms frames, ANSI S3.5 third-octave importance, plus a listening floor of -80 dB minus the master gain from cues.json. Ported from tools/animatic/check_sound.py. | every line at or over `qa.sii.fail`; lines under `qa.sii.target` are listed | `qa.sii` |
| `sfx-sync` | For every sfx cue in cues.json, the onset nearest its placement time in the MP4's sound (the mix if there is no MP4 sound). An onset is a rise of `qa.onsetRiseDb` in any of `qa.onsetBandsHz` over the `qa.onsetWindowMs` before it; the lowest band uses `qa.lowBandFrame`-sample frames. The fx stem's own onset is also recorded. | every onset within `qa.syncFrames` frames | `qa.onset*`, `qa.lowBandFrame`, `qa.syncFrames` |
| `captions` | edit/captions.json | Every chunk is up for at least `captions.minFrames` frames, unless the freeze cut it. No two spoken chunks are up at once. At most `earlyFrames` early and `max(pushFrames, lateFrames)` late. Within `captions.chunk` maxWords/maxChars. Every line is captioned, except `reveal` lines and lines with `marks.<line>.off`. The captioner reported no problems. | `captions.*` |
| `layout` | edit/layout.json, per frame, for every box past its pop-in (`settled`). The freeze ring and in-world tracked text are exempt from the first two rules. Face boxes come from `clips/<shot>.tracks.json`, mapped through the same edit-fx window (punch, shake, freeze) the export used. | Every box is inside `safeZone` (+-`qa.layoutTolPx`). No two boxes of different groups overlap; the end card's parts are one group. No caption, sound caption or overlay overlaps a face, or any part named in `captions.keepClear` / `overlays.keepClear`. | `safeZone`, `qa.layoutTolPx`, `*.keepClear` |
| `music-under-voice` | Per line: voice-stem mean power minus music-stem mean power over the line, on the pre-master stems. Lines with no music, or only faint beds under them, are left out. | every difference inside the range (+-0.05 dB) | `sound.musicUnderVoiceDb` |
| `grounded` | `probe/ground.json` from `npm run probe`: per cast member and per background-life figure (`life:<key>`), every `step` frames, the gap from the bottom of the legs to the first solid, visible surface straight below (other figures and sprites ignored). Each shot's entry carries its render-cache key. | No float over `qa.grounded.tol` for two samples or more unless the member is in a fly, ride or jump, or marked `air: true`. No sink deeper than `qa.grounded.sinkTol` lasting `qa.grounded.sinkSeconds`. Every shot probed, and its clip in `clips/` is the cache file the probe's key names (otherwise: stale, re-run the probe). | `qa.grounded` |

## Build-fail checks (named by `cfg.buildFail` rules)

| check | params | Pass when |
|---|---|---|
| `runtime_range` | `range` | timeline duration inside the range |
| `narrator_wps` | `range`, `maxBeat`, `roles`, `except` (beat labels) | Over the lines of those roles: words / spoken seconds inside the range, and no beat over `maxBeat`. Words count tokens with a letter or digit; spoken seconds are the measured line lengths. |
| `beat_count` | `range` | number of beats inside the range |
| `beat_seconds` | `range`, `except` | every beat with lines (not labelled in `except`) lasts within the range |
| `hook_seconds` | `label`, `maxSeconds`, `maxWords` | the labelled beat's spoken span (first line start to last line end) and word count are within the limits |
| `narration_no_digits` | `roles` | no digit in those roles' line texts (the captions show digits) |
| `has_cta` | `label`, `words` | There is a beat with that label. `cta.line` is the last line, in that beat, with a word count in the range. `cta.card.goal` is set. |
| `has_end_card` | `minHold` | an `end_card` overlay is up at least `minHold` s |
| `has_freeze` | `minSeconds` | a freeze fx holds at least `minSeconds` |
| `freeze_last` | none | the freeze runs to the last frame; no line starts after the CTA line |
| `shot_count` | `main`, `maxInserts` | Main shots inside `main` and inserts at most `maxInserts`. An insert is a shot with `camera.preset: insert` or `insert: true`. |
| `locked_decals` | `roles`, `faceless`, `allowBlink` | Those roles never change or blink their decal: no `decal`/`blink`/`emote`/`expression` actions and one decal across their shots. The roles in `faceless` (default `['threat']`) wear none. With `allowBlink` a `blink` action is allowed (a creature's 3D eyes). |
| `hook_starts` | `label`, `text` | The first line of the beat labelled `label` starts with `text` (case-insensitive, commas ignored). |
| `callback_line` | `hookLabel`, `ctaLabel`, `minWords` | The last spoken line before the CTA beat repeats at least `minWords` of the hook's content words (3+ letters, not stop words). |
| `min_screen_gap` | `role`, `others`, `px` | The smallest on-screen gap between the role's body box and every other listed role's body box is at least `px`, through the edit-fx window. These are bounding boxes, so the gap is coarse and conservative. |
| `threat_static` | `role`, `tolPx`, `exceptDo` | the role's body box moves at most `tolPx` within each shot (clip pixels, before the edit fx); shots where the role has an action in `exceptDo` (e.g. `walk`) are skipped |
| `silence_before_peak` | `mark`, `seconds` | The run of mix samples below `qa.silence.mixBelowDb` before the mark lasts within `seconds` (+-0.01 s). The run ends 5 ms before the mark, which leaves the peak's own attack out. |
| `peak_loudest` | `mark` | The highest momentary loudness (ebur128, 400 ms) of the windows around `mark + qa.peakWindow` is at least that of every other window. |
| `no_whisper` | none | no line in video.yaml has a `whisper` voice fx |
| `label_present` | `type` | Such an overlay exists, starts on the first cut after the `hook` beat (+-1 frame), and runs to the end. |
| `tally_carries` | `key`, `type` | An overlay of `type` (default `tally`; e.g. a `counter` with `carry: <key>`) exists, and its start equals `carry.yaml <key>.count`. With no carry entry (the first video of a series) it passes and says so. |
| `captions_spell_script` | none | Per line, the caption chunks put together spell the script (letters and digits; numbers as the captions show them). |
| `caption_colours_max` | `max` | At most `max` spoken-caption colours are on screen on any frame. Sound captions (F5) are not spoken captions and are not counted. |
| `music_under_voice` | `range` | as the core check |
| `one_voice_per_character` | none | Each speaker's lines use one Kokoro voice, from audio/measured.json. When `voices.fitSpeed` is false they also use one speed. |
| `only_roles_speak` | `roles` | every line in the timeline belongs to a cast member with one of those roles (a narrator-only format) |

To add a check, write `fn(q, params) -> (ok, measured, details)` in `checks.py`, add it to `CHECKS`, and name it in a
`buildFail` rule (`{ id, check: '<fn name>', params: {...}, message }`). `q` (class `Q`) loads each input lazily
and raises `Missing` when a file is not there.
