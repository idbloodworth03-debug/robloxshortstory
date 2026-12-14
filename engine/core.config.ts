// CORE CONFIG: every fixed number from docs/core-rules.md, in one place. Every video in every niche starts here.
// A format pack (formats/<name>/format.config.ts) overrides any of these keys; project.yaml and video.yaml can
// override them again under `overrides:`. Objects merge key by key; arrays and plain values are replaced.
// Nobody retypes a number: code reads it from the merged config (resolved.json -> cfg).
//
// Units: seconds, pixels at the export size (1080x1920 for 9:16), three.js units (a standard figure is 5.25 tall),
// dB / LUFS / dBTP for sound. Ranges are [min, max]. Rule references (B2, F1, ...) point into docs/core-rules.md.
// Key names are fixed (engine code reads them): add keys freely, never rename or remove one. Values were checked
// against docs/core-rules.md; a value marked "engine" is a working default no rule fixes. Night-only presets live
// in formats/horror-comedy (lightMoods, grade 'night').

const core = {
  version: 1,

  // where things live (relative to the repo root)
  paths: {
    python: 'tools/animatic/.venv/bin/python', // Kokoro (kokoro-onnx), sherpa-onnx, numpy, soundfile, Pillow
    models: 'tools/animatic/models',           // kokoro-v1.0.int8.onnx, voices-v1.0.bin, asr-zipformer-en/
    three: 'tools/storyboard/node_modules/three', // three.js 0.170.0
    cache: 'cache',                            // content-hash caches: tts/, sfx/, music/, shots/
    out: 'out',                                // build products (out/build) and logs (out/logs)
    fonts: {
      black: '/usr/share/fonts/opentype/inter/Inter-Black.otf',
      extraBold: '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf',
      bold: '/usr/share/fonts/opentype/inter/Inter-Bold.otf',
      blackItalic: '/usr/share/fonts/opentype/inter/Inter-BlackItalic.otf',
      handwriting: '/usr/share/fonts/opentype/inter/Inter-SemiBoldItalic.otf', // SETUP: the handwriting font
    },
  },

  // picture format
  video: {
    fps: 30,
    aspect: '9:16',                           // default; formats may allow '16:9' (long videos)
    sizes: { '9:16': [1080, 1920], '16:9': [1920, 1080] },
    preview: { scale: 0.5, fps: 15, quality: 'draft', crf: 20 }, // the preview stage: 540x960 drafts; preview.mp4 x264 CRF
  },

  // runtime and pacing defaults (STORY: "Length and pace"); every format sets its own
  length: {
    kind: 'short',                            // 'short' | 'long'
    seconds: [50, 60],                        // the house rules' original Shorts hard limits (A1); formats override
    long: { seconds: [60, 600], aspects: ['16:9', '9:16'] }, // engine: used only when a format sets kind: 'long'
  },
  pace: {
    narratorWps: [2.5, 2.9],                  // words per second per spoken beat (the creator's Part-2-on pace)
    maxWps: 3.0,                              // no spoken beat over this
    beats: [14, 20],
    beatSeconds: [3, 6],                      // spoken beats
    ctaExempt: true,                          // the CTA beat is not held to the per-beat pace (A1, S)
  },
  cuts: {
    meanShot: 2.25,                           // C2: mean seconds per cut (not counting the freeze)
    maxShot: 4.5,                             // C2: longest cut
    changeEvery: 4.0,                         // C2: a shot over this gets a visible change ...
    changeAt: 0.6,                            // C2: ... about 60% of the way through (a snap punch-in or a push)
    range: [0.6, 4.5],                        // C2: cut lengths
    count: [22, 26],                          // C2: cuts per video (a format with another runtime sets its own)
    shortShare: 0.5,                          // C2: about half the cuts at 2 s or under ...
    shortSeconds: 2.0,                        // ... this long
    coverage: { inserts: 0.4, closeUps: 0.25, mediums: 0.12, wides: 0.2 }, // C2: share of cuts by shot type
    reaction: [1.8, 2.3],                     // C2: static reaction close-ups, seconds
    gagInsert: 0.6,                           // C2: physical gags cut to inserts this long, synced to their sounds
    snapPunch: [1.2, 1.25],                   // C2: snap punch-in scale, on the key word's frame
    creep: [1.08, 1.12],                      // C2: slow creep across a tension shot (from 1.0)
    reusePunch: 1.15,                         // C2: a reused setup that must read as new
    touchRampFrames: 2,                       // C2: the whoosh-and-thud cut to the aftermath has a 2-frame speed ramp
    reachShortPx: 55,                         // C2: a frozen reach stops at least this short of the other figure
  },

  // how beats and lines are laid out on the timeline (engine/lib/timeline.ts)
  timing: {
    beatLead: 0.03,                           // D3: a line starts 30 ms after its beat starts
    lineGap: 0.12,                            // D3: 0.09-0.16 s between back-to-back lines
    sentenceGap: 0.15,                        // D3: 0.10-0.20 s breaths inside a line (audio stage joins sentences)
    beatTail: 0.3,                            // engine: silence after a beat's last line (D3: at least 0.01 s)
    silentBeat: 1.0,                          // length of a beat with no lines and no `dur`
    estimateWps: 2.7,                         // estimate before the audio stage measures the lines
    beatMovedWarn: 0.3,                       // ORDER OF WORK step 2: re-approve only if a beat moves more than this (s)
    gaps: {                                   // D3: voice gaps (s)
      backToBack: [0.09, 0.16], breath: [0.1, 0.2], beforeReveal: [0.4, 0.8],
      soundOnlyBeat: [1.4, 2.1], aroundStinger: 0.6, minInternalPause: 0.08,
    },
    fitMargin: 0.08,                          // D3: a line fits inside the beat length minus 80 ms ...
    endBefore: 0.01,                          // D3: ... and ends at least 10 ms before the beat ends
    oneWordOpener: 0.27,                      // D3: a one-word opener after a cut gets about 0.27 s (8 frames)
    nearCutWarn: 0.1,                         // D3/H3: list lines ending less than this before the next cut
    maxSyncMoveFrames: 2,                     // D3: after a voice change no sync event moves more than 2 frames
  },

  // B2: renderer
  render: {
    pixelRatio: 1,
    antialias: true,
    msaa: 4,                                  // HalfFloat render target samples
    toneMapping: 'ACESFilmic',                // applied once, sRGB output
    outputColorSpace: 'srgb',
    exposure: { default: 1.25, range: [1.0, 1.4] },
    shadows: { type: 'PCFSoft', mapSize: [1024, 2048], keyMapSize: 4096, bias: [-0.002, -0.0002], normalBias: [0.005, 0.02] },
    internalScale: 1.0,                       // may drop to fastScale for speed, then upscale + unsharp
    fastScale: 0.75,                          // B2
    chromiumArgs: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], // SETUP
    frame: { format: 'jpeg', quality: 0.95 }, // SETUP: canvas read-back (JPEG at 0.95, or PNG)
    unsharp: { amount: [0.3, 0.35] },
    intermediate: { codec: 'libx264', preset: 'medium', crf: 14, pixFmt: 'yuv420p' },
    workers: { max: 6 },                      // CPU cores - 1, at most this many
    gpu: 'auto',                              // 'auto' tries GPU WebGL first, falls back to SwiftShader
    draft: { shadowMapSize: 1024, msaa: 2, motionBlur: false, dof: true, bloom: true }, // preview quality (msaa 2: no jagged edges in look checks)
  },

  // B2 finishing + C4 edit effects
  post: {
    dof: { aperture: { wide: [0.0004, 0.0007], close: [0.0009, 0.0016], macro: [0.003, 0.004] }, maxblur: [0.004, 0.014] },
    bloom: { strength: [0.35, 0.55], radius: [0.45, 0.55], threshold: [0.82, 0.95], bright: { strength: [0.25, 0.35], threshold: [1.0, 1.2] } },
    vignette: { from: 0.35, alpha: [0.5, 0.6] },
    grain: 0,                                 // animated mono grain: off (the creator: it read as TV static). A format or grade may opt in, e.g. 0.01-0.02; ±grain x 255, new seed per frame (mulberry32)
    motionBlur: { shutterDeg: 180, subframes: { hold: 1, normal: [2, 4], snap: [5, 12] } },
    grades: {},                               // per-mood colour grades (engine/post); formats may add or tune them
    grade: 'neutral',                         // default grade when a shot names none (horror-comedy: 'night')
    punchIn: { scale: [1.2, 1.25], frames: 0 }, // C2: a snap punch-in is an instant jump (0-frame ramp) to 120-125%
    shake: {                                  // C4: frame shake in the edit; decays linearly, the scale bump quadratically
      small: { px: 12, frames: 8, bump: 0.03 }, // normal hits: 8-9 frames, 10-14 px, 3% bump
      stamp: { px: 8, frames: 6, bump: 0.02 },  // a stamp slam
      big: { px: 24, frames: 12, bump: 0.06 },  // the biggest hit
    },
    freeze: { flashFrames: 3, tint: 0.18, punch: 1.2, punchFrames: 8 }, // the freeze fx defaults (C5's numbers; the format restates its own)
    // also read by engine/post/edit_fx.py when set (code defaults = C5's numbers; kept out of this object so the shot
    // cache, which hashes cfg.post, is not invalidated): freeze.flash { rgb, alpha }, freeze.tintRgb, freeze.vignette,
    // freeze.ring { r, stroke, drawFrames, maxR (fraction of the width) }, freeze.belowCard { darken, blurPx, rampFrames, offsetPx, featherPx },
    // freeze.hide [captions label tally ...], freeze.ctaDelay; post.editGrade { <grade name>: { lift, knee, coldShadows } }
    // (a 2D shadow lift + cold shadows on shots with that grade, when a format asks for one)
    silenceCrush: 0.25,                       // C4: in a scripted dead-silence beat, crush the picture 25% toward black
    impact: { leadFrames: [0.3, 0.4], ringFrames: [4, 8], ringHz: [7, 13] }, // C4: full displacement on the event frame, then a damped ring
    impactDust: { count: 40, size: [0.04, 0.07], opacity: 0.9, minBrightness: 0.22 }, // C4: at least 40 particles
  },

  // B3: the standard figure (units)
  figure: {
    height: 5.25,
    leg: { size: [1, 2, 1], hip: [0.5, 2] },
    torso: { size: [2, 2, 1], y: 3 },
    neckGap: 0.08,
    head: { r: 0.62, h: 1.15, bevel: 0.16 },
    arm: { size: [1, 1.72, 1], shoulder: [1.5, 3.95] },
    hand: { widthRatio: 0.78, h: 0.42 },
    round: { limb: 0.1, torso: 0.12, feet: 0.06, segments: 3 },
    material: {
      body: { roughness: 0.36, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.22 },
      hair: { roughness: 0.3 },
      fabric: { roughness: [0.55, 0.75], clearcoat: [0.1, 0.2] },
      matte: { roughness: 0.9 },
    },
    scale: [0.85, 1.15],                      // B3: example range; each character's scale is set in the bible
    hairScale: 1.06,
    maxRattleRad: 0.12,                       // C3: limit every rattle or wobble to about 0.12 rad
    handInsetPx: 50,                          // C3: hands stay at least 50 px inside the frame
    thumbInInsertsOnly: true,                 // B3: a block thumb only in hand-only inserts
  },

  // B4: printed face decals
  face: {
    canvas: [1024, 512],
    proud: 0.004,
    arcDeg: 171,
    heightFrac: 0.78,
    ink: '#111111',
    eye: { rx: 0.03, ry: 0.11, dx: [0.085, 0.09], y: [0.42, 0.47] },
    catchlight: { rx: 0.01, ry: 0.03, dx: -0.008, dy: -0.045 },
    mouth: { y: 0.74, w: 0.07, stroke: 0.03 },
    underlight: { clearcoat: 0, roughness: 0.85, specular: 0.3 },
    decals: ['default', 'blink', 'happy', 'sad', 'angry', 'scared', 'deadpan', 'shocked'],
    swapOnCutOnly: true,                      // B4: swap the whole decal on one frame, on a cut (a format may relax it)
  },

  // B5: sets (units)
  set: {
    doors: { entry: [3.8, 7.8], interior: [3.0, 7.2], closet: [3.0, 7.4] },
    wallHeight: 9.5,
    wall: { roughness: 0.92 },
    floor: { roughness: 0.35, envIntensity: [0.5, 0.6] },
    metal: { color: '#c29a45', metalness: 0.95, roughness: 0.28, envIntensity: [2.0, 4.0], envDefault: 2.5 }, // B5: Ep 1's brass
    maxPropCheat: 1.8,
    dressingProps: [2, 3],
  },

  // B6: lighting technique (mood presets live in engine/lights and the formats)
  light: {
    oneKey: true,
    flicker: [0.02, 0.03],
    phoneBreath: { depth: [0.035, 0.05], period: [1.2, 1.7] },
    flare: { gain: [1.6, 2.4], decay: [0.1, 0.14] },
    dustMotes: { normal: [36, 70], beam: [70, 140] },
    lightOff: { afterglowFrames: 4, adaptSeconds: 0.6 }, // C4: click off on one frame; a cold fill adapts up after
    twinCrossfadeFrames: 14,                  // C4: never snap a hard shadow across a prop; crossfade a twin light
    // B6 base night look (engine/lights reads these; day rigs keep their own defaults in engine/lights/rigs.js)
    base: {
      background: '#03050b',
      fog: { color: '#04070f', density: [0.008, 0.02], default: 0.012 },
      hemi: { sky: ['#1d2d52', '#2a3d66'], ground: ['#0a0705', '#140b06'], intensity: [0.16, 0.35], wide: [0.55, 0.62] },
      env: { room: '#060a14', warm: { color: '#ff8a2a', gain: 5, scale: [0, 1.6] }, cold: { color: '#7090d0', gain: [1.3, 1.4] }, intensity: [0.14, 0.25], off: 0.12 },
    },
    warm: { emissive: '#ff9a3c', emissiveK: [6, 9], spot: { color: '#ff8a2a', intensity: 45, angleDiv: 2.4, penumbra: 0.95, decay: 2 }, rim: { color: ['#ff9a50', '#ffa060'], intensity: [6, 40] } },
    phone: { screen: ['#5a8cff', '#bcd6ff'], screenK: [0.6, 2.2], rect: { color: '#9fc4ff', intensity: [3, 6] }, point: [0.6, 3], faceKey: { color: ['#9fc4ff', '#bcd0ff'], intensity: [14, 34] } },
    flashlight: { color: '#f4f7ff', intensity: [16, 70], angle: [0.3, 0.5], penumbra: [0.55, 0.9], decay: [1.4, 1.5], mapSize: 2048 },
    cold: { fill: { color: '#5a6c9e', intensity: [0.7, 3.5] }, rim: { color: '#8aa8e8', intensity: [10, 22] } }, // never a pure-black void
    moon: { color: '#a9c6ff', intensity: [110, 300], typical: [220, 260], slats: [8, 9], open: [0.45, 0.55] },
    rigs: {},                                 // per-rig overrides by name (keys as in engine/lights/rigs.js DEFAULTS)
  },

  // C1/C2: camera and shot grammar
  camera: {
    clampMaxFov: 70,                         // indoors the camera stays inside the room; a pulled-in framing widens to at most this vertical fov (shot params.clamp: false = cutaway)
    // C1: vertical fov in degrees (flat inserts 26; close-ups and MCUs 33-48; mediums and medium-wides 55-64;
    // wides and floor-level POVs 72-92). One default per preset, inside its range.
    fov: { xcu: 33, cu: 38, mcu: 44, medium: 58, wide: 80, insert: 26, mediumWide: 62, lowPov: 80 },
    fovRange: { closeUp: [33, 48], medium: [55, 64], wide: [72, 92], insert: 26 },
    eyeHeight: 5.3,                           // C1: camera at eye level for a standing close-up
    height: { low: [2.0, 3.1], threatPov: [0.18, 0.6], establishing: [6.8, 7.6], overhead: [12, 25] }, // C1: sitting/kneeling/lying, floor POV, establishing and medium-wides, aftermath gags straight down
    handheld: { amp: 0.008, speed: 0.7 },     // C1: tense shots only: 0.004-0.013 units of smooth noise at 0.5-0.9 Hz
    push: [0.06, 0.15],                       // C1: slow push-ins on tension shots, share of the distance, eased
    pitchDeg: [1.5, 3.5],                     // C1: pitch only to clear the caption band and the top overlays; never roll
  },

  // C3: acting
  acting: {
    anticipation: 0.2,                        // C3: about 0.2 s of counter-move before each big move
    overshoot: [0.03, 0.08],                  // C3: 3-8% past the target ...
    settle: [0.1, 0.35],                      // C3: ... settling in 0.1-0.35 s
    idleBreath: { period: [3.0, 3.4], amp: 0.023, nod: 0.02 }, // C3 calm: body bob 0.022-0.025 units, head nod about 0.02 rad
    blink: { every: [2.5, 5.0], dur: 0.11, frames: [3, 4], maxPerShot: 1 }, // C3: 3-4 frames, at most about once a shot, never on a sync frame (`every` is engine spacing)
    fear: { breathPeriod: [1.15, 1.6], breathScale: 1.3, trembleHz: [6, 12], trembleAmp: [0.01, 0.035], afterScare: 2, glanceBack: 0.6 }, // C3
    startle: { peakFrames: 3, hold: 0.35 },   // C3: peaks within 3 frames of the hit, then holds about 35% of the pose
    headTurn: { dur: [1.1, 1.45], overshootDeg: 3 }, // C3: sine ease
    deadHoldFrames: 5,                        // C3: total freeze (no breathing) for a record-scratch gag
    runFramesPerStep: [8, 10],                // C3: runs, with a forward lean; stance foot pinned
    walk: { speed: 2.8, legSwing: 0.35, armSwing: 0.9 }, // engine: walk speed (units/s), leg swing (rad), arm swing (x leg angle)
    run: { legSwing: 0.55, armSwing: 1.5, lean: 0.18 },  // engine: run stride (rad), arm swing, forward lean (rad); cadence from runFramesPerStep
    jump: { height: 1.6, air: 0.55 },         // engine: jump apex (units) and time in the air (s); anticipation/overshoot from above
    dance: { bpm: 120 },                      // engine: dance loops (loop1 loop2 loop3) run on this beat unless an action sets bpm
  },

  // D: voices and the line chain
  voices: {
    engine: 'kokoro',                         // Kokoro v1.0 (kokoro-onnx), en-us, 24 kHz
    sampleRate: 24000,
    lang: 'en-us',
    speed: { default: 1.0, cap: 1.35, bisectSteps: 6 }, // D2: TTS speed x any atempo counts toward the cap
    fitSpeed: true,                           // D2: render each line at the slowest speed that fits its slot (horror-comedy: false, one fixed speed)
    oneVoicePerCharacter: true,               // D1: each voice locked (name, base speed, pitch, effects) for the series
    calibration: { words: 30, seconds: [8.7, 9.3] }, // D2: a 30-word test line at base speed takes 8.7-9.3 s
    chain: { sampleRate: 48000, highpassHz: 75, compressAboveRmsDb: 4, lufs: -16.2, truePeak: -5, levelTolLu: 0.1 }, // D3: lines within about 0.1 dB
    compressor: { ratio: 3, kneeDb: 6, attackMs: 4, releaseMs: 80 }, // D3: only syllables 4 dB above the line's active RMS
    monoAloneLufs: -19.2,                     // D3: the same mono file measured alone
    limiterPasses: 4,                         // D3: repeat gain plus limiter up to 4 times
    limiterReleaseMs: 50,                     // engine: the line limiter's release (the audio stage sets each line by one gain into one limiter pass, bisected to the target)
    asr: { threads: 2 },                      // engine: sherpa-onnx recognizer threads (word times + the H1 ASR check)
    trim: { belowPeakDb: -45, rmsMs: 5, headMs: 15, tailMs: 40, fadeInMs: 10, fadeOutMs: 30, reverbFadeMs: 50 }, // D3
    ellipsis: { fadeOutMs: 30, silence: 0.15, fadeInMs: 4 }, // D2: Kokoro doesn't pause at "..."; render the halves apart
    leadWord: { pauseMs: 15, belowDb: -35, fadeInMs: 4 },    // D2: the throwaway lead word ("Oh,") cut at its first pause
    fx: {                                     // named voice effects (ffmpeg filter chains); formats may add more
      wall: 'lowpass=f=3000:poles=2',         // a light muffle through a wall (low-pass about 3 kHz, 12 dB/oct; Parts 2-4)
      phone: 'highpass=f=300,lowpass=f=3400,acompressor=threshold=-18dB:ratio=3', // D1: band-passed 300-3400 Hz, light saturation (+ phoneHissDb)
      device: 'highpass=f=500,lowpass=f=2800,acrusher=bits=10:mix=0.25', // engine: a harsher speaker (radio, monitor, intercom)
    },
    phoneHissDb: -45,                         // D1: a faint line hiss under the phone/device chain
    pitchSemitones: [-3, 0],                  // D1: the only pitch shifts the house rules use (-1 behind a barrier, -3 copying); formats may set [0, 0]
    whisper: {                                // D2: blend with a phase-randomised copy; the largest share ASR still hears fully
      allowed: true,                          // a format may switch it off (horror-comedy from Part 2 on)
      shares: [0.55, 0.5, 0.45, 0.4, 0.35, 0.3, 0.25, 0.2],
      stft: { frame: 64, hop: 16 }, highpassHz: 200, shelf: { hz: 3000, db: 4 },
    },
  },

  // E: sound, music, mix
  sound: {
    sampleRate: 48000,
    hardCutFadeMs: 8,                         // E1/E3: every dead stop and stem end goes through an 8 ms fade
    cueRampSamples: 12,                       // engine
    crossfade: 1.0,                           // E1: music changes with a 1.0 s crossfade unless the script calls a dead stop
    musicUnderVoiceDb: [15, 20],              // E1/H1: music 15-20 dB under the voice on every line (mean power)
    musicPullTo: 15.5,                        // E1: too loud: pull the whole bus down to 15.5 dB under
    musicLetUpTo: 19.5,                       // E1: too deep: let only ducked cues back up to 19.5 dB under
    sidechain: { rmsMs: 10, mapDb: [-48, -34], lookaheadMs: 30, attackMs: 20, holdMs: 100, releaseMs: 250, duckDb: [8, 12] }, // E1
    fxUnderVoiceDb: 17,                       // A3/E2: a hit under a spoken line peaks 17 dB under the narrator's peak, no sub ...
    hitUnderLineDuckDb: 6,                    // ... and is sidechain-ducked 6 dB
    sfxDuckDb: [3, 8],                        // E2: most SFX ducked 3-8 dB under the voice ...
    tailDuckFromMs: [30, 50],                 // ... on a hit, only the tail from 30-50 ms in
    wordDuck: { db: [18, 30], attackMs: 5, holdMs: 60, releaseMs: 40, lookaheadMs: 12 }, // E2: an SFX decorating a word
    muffledVoiceCutHz: 1500,                  // E2: SFX over speech sit above the voice band, or above a muffled voice's cut-off
    cueTolMs: 0.5,                            // E2: each cue within 0.5 ms of its event ...
    cueOnsetMaxFrames: 1,                     // ... first audible sample at most 1 frame after
    hit: { clickHz: [900, 6000], thockHz: [150, 505], drive: 3.5 }, // E2: layered hits, soft tanh saturation
    phone: { testHighpassHz: 250, minEnergyHz: 200, lowMidHz: [180, 290], attackMs: 7 }, // E2: phone-speaker energy
    faint: { lowpassHz: 700, peakDb: -26 },   // E2: faint but audible, un-ducked, +audibilityDb in some band
    ambience: { roomTone: -54.5, roomToneAfterScare: -58.5, buildingHum: -48.5, appliance: -36, applianceOff: -45.5 }, // E2, RMS before master
    variation: { levelSdDb: 0.8 },            // E2: seeded level, timing and pan variation on repeated SFX
    revealDunDelay: 0.1,                      // E2: a low "dun" about 0.10 s after a sharp reveal hit
    duckRamp: 0.1,                            // E1: ramps take at most 100 ms
    audibilityDb: 6,                          // E2/H1: every cue +6 dB over the rest of the mix in some third-octave band
    levels: {                                 // engine: default cue peak (dBFS, by id or family) and bed RMS; a cue's gain: is dB re these
      peak: { default: -12, hit: -8, door: -10, step: -22, jump: -16, land: -14, ui: -14, whoosh: -16, swish: -18, sting: -10,
              riser: -14, heartbeat: -12, boing: -12, pop: -14, squeak: -16, 'record.scratch': -10 },
      bedRms: { default: -48, 'crowd.murmur': -42, birds: -46, rain: -42 }, // room.tone, hvac, fridge.hum use sound.ambience
    },
    underLineFamilies: ['hit', 'door', 'land'], // A3/E2: these families get the fxUnderVoiceDb cap, sub cut and duck under a line
    subCutHz: 120,                            // engine: the "no sub" high-pass on a hit under a line
    roomSendDb: -12,                          // engine: a cue's `room:` reverb send when only the space is named
    musicLevel: -27,                          // engine: music RMS (dBFS, before the master) when neither the cue nor cfg.music.moods sets one
    ambienceDuckDb: 2,                        // engine: ambience beds duck this much under the voice
  },
  mix: {
    lufs: -14,
    lufsTol: 0.05,                            // E3: -14.0 LUFS integrated within 0.05 LU after the limiter ...
    passes: 6,                                // ... in up to 6 passes
    truePeakWav: -1.5,                        // E3: limiter ceiling on the WAV ...
    truePeakMp4: -1.0,                        // ... so the AAC stays at or below -1.0 dBTP
    lra: 1.5,                                 // E3: about 1.5 LU
    limiterMaxDb: 2,                          // E3: at most 2 dB of limiting
    limiter: { oversample: 4, lookaheadMs: 1.5, releaseMs: 80 }, // E3
    voicePeakDbtp: -5,                        // E3: the voice peaks at -5 dBTP before the master
    stemMaxDbfs: 0,                           // E3: the build fails if any stem reaches 0 dBFS
    bitDepth: 24,                             // E3/D3: 48 kHz 24-bit everywhere
  },

  // F1: safe zones per aspect (pixels at export size)
  safeZone: {
    '9:16': { x: [80, 920], y: [160, 1420], captionBand: [1150, 1270] },
    '16:9': { x: [96, 1824], y: [64, 980], captionBand: [860, 960] }, // engine: no rule covers 16:9 yet
  },
  platformUi: {                               // F1: what each app covers at 1080x1920 (px), for the H2 position checks
    tiktok: { bottom: 480, right: [140, 164], top: [120, 160] },
    shorts: { bottom: [300, 400], right: [96, 120], top: 120 },
  },

  // F2-F4: spoken captions
  captions: {
    font: 'black',
    allCaps: true,
    size: 116,
    maxWidth: 760,
    stroke: 10,
    shadow: { alpha: 0.5, offset: 5 },
    wordSpace: 1.35,
    centreX: 540,
    capsY: 1210,
    capHeight: 84,                            // F2: capitals about 84 px at 116 px
    docCapsY: 1360,                           // F2: under a mid-screen document overlay
    endCard: { centreX: 500, capsY: 1344 },   // F2/C5: CTA captions under the end card
    pop: [0.8, 0.93, 1.05, 1.0],              // F2: over 4 frames, no fades, no typewriter
    plainShare: 0.67,                         // F3: about two-thirds of the narrator's chunks stay white
    align: { padSeconds: 1.0, pauseBelowDb: -35, pauseMinMs: 40, valleyDb: -18, riseDb: 12, riseMs: 15, minMsPerLetter: 35 }, // F4: sherpa-onnx word times and their snapping
    chunk: { maxWords: 3, maxChars: 14 },
    useDigits: true,
    minFrames: 8,
    earlyFrames: 1,
    pushFrames: 3,
    lateFrames: 3,
    lastHold: 0.15,
    maxColoursOnScreen: 2,
    colours: { default: '#FFFFFF', key: '#FFE600', danger: '#FF2E2E' }, // roles add theirs in the format
    styles: {},                               // F3: named role styles { colour, italic, jitterPx, jitterEveryFrames, scale } (formats add)
    autoKey: 'last',                          // engine: with no caption marks, colour the last chunk of each narrator sentence of 2+ chunks 'key' (false: off)
    yCandidates: [1210, 1250, 1290, 1330, 1170, 1130], // engine (Parts 3-4): capitals y tried per shot until no tracked face is touched
    keepClear: ['features'],                  // F1/F6: tracks.json objects (<cast>.<part>) captions and overlays keep off (features = printed eyes + mouth)
    keepMarginPx: 6,                          // Parts 3-4: px between a caption's ink and a keep-clear box
    jitter: [[1, -0.67], [-1, 0.67], [0.67, 0.67], [-0.67, -0.67]], // Parts 1-4: the jitter offsets (x jitterPx), changed every jitterEveryFrames
    dropFullStop: true,                       // Parts 1-4: a chunk drops a lone trailing full stop ('...', '?', '!' and ',' stay)
  },
  // F5: sound captions
  sfxCaptions: { scale: [1.34, 1.48], colour: '#FF2E2E', stroke: 12, shadow: 6, punch: [1.12, 1.0], punchFrames: 3, x: 500, y: [760, 940], hold: 0.5, countedHoldFrames: 10,
    shake: { px: 9, frames: 8 }, bigShake: { px: 16, frames: 12 } }, // F5: decaying shake; the biggest scare's caption holds to its beat's end

  // F6: overlays (positions at 1080x1920)
  overlays: {
    palette: ['#FFFFFF', '#FFE600', '#FF2E2E', '#3DFF6E', '#B58CFF'], // F6: the only screen-overlay colours
    font: 'black', smallFont: 'extraBold', shadowAlpha: 0.5, // F6: Inter Black ALL CAPS (ExtraBold for small UI text)
    inWorld: { ink: 'dark-blue', marker: 'red' },           // F6: tracked in-world text uses believable in-world colours
    settleFrame: 4,                           // F6: a box is layout-checked from its 4th frame (the end card after its bounce)
    label: { size: 38, stroke: 5, capsY: 200, fade: 0.25, hideBand: [160, 240] }, // F6: hidden during punch-ins into y 160-240 and on the freeze
    tally: { size: 38, colour: '#FF2E2E', right: 920, capsY: 284, tickFrames: 6, tickScale: 1.3 }, // tick pop: Part 4 (1.3x -> 1.0x over 6 frames)
    readout: { size: 56, left: 84, capsY: 300, colour: '#FF2E2E', flipFrames: 2 }, // colour: Parts 1-4's red clock; a new reading folds in over 2 frames
    counter: { size: 56, capsY: 352, colour: '#FFFFFF', popFrames: 4 },  // engine (Part 1's knock counter: top centre, under the label)
    progress: { r: 25, gap: 92, y: 352, on: '#FFE600', off: '#FFFFFF', offAlpha: 0.35, stroke: 4 }, // colours: engine
    cornerPop: { size: 72, colour: '#FF2E2E', right: 920, capsY: 1040, hold: 0.8 }, // hold: engine
    stamp: { from: 1.7, dur: 0.13, tilt: -8, scale: 0.66, flyDur: 0.27, size: 150, hold: 0.6, centre: [500, 820], colour: '#FF2E2E', border: 8 }, // size/hold/centre/border: engine
    nameTag: { box: [200, 140], fill: 0.8, outline: 3, radius: 20, arrow: [34, 40], maxRight: 920, bounce: 0.3, size: 30, colour: '#3DFF6E', gapPx: 24 }, // text size, outline colour, gap to the head: engine
    chat: { width: 760, radius: 28, gap: 18, size: 44, top: 380, pad: [26, 18], them: '#FFFFFF', me: '#3DFF6E', ink: '#111111', pop: 0.25 }, // engine
    list: { size: 56, gap: 20, top: 300, width: 760, paper: '#ECE2B8', ink: '#282A46', marker: '#FF2E2E', slideFrames: 8, circleDraw: 0.4, tilt: -1.2 }, // engine (Parts 2-4's rule strip)
    tracked: { size: 44, gapPx: 16 },                    // engine: tracked_text above its anchor
    reveal: { size: 72, capsY: 760, maxWidth: 760, lineGap: 16 }, // engine: payoff text built word by word (A8)
    keepClear: ['features'],                             // F6: tracks.json parts every overlay keeps off (name tags: always the face)
    endCard: { box: [830, 560], radius: 44, fill: 0.59, outline: 3, outlineAlpha: 0.27, centre: [500, 995], heart: { size: 96, y: 785, pulse: 0.12, hz: 1.25, colour: '#FF4060' }, lines: { size: 174, stroke: 12, shadow: 6, y: [973, 1167], maxWidth: 780 }, pulse: 0.012, bounce: 0.32, minHold: 4.5 },
  },

  // G: export
  export: {
    video: { codec: 'libx264', preset: 'medium', crf: 20, maxrate: '11M', bufsize: '22M', profile: 'high', pixFmt: 'yuv420p', colour: 'bt709' },
    audio: { codec: 'aac', bitrate: '320k', sampleRate: 48000, channels: 2 },
    flags: ['-shortest', '-movflags', '+faststart'], // G
    maxMB: 100,                               // G: keep the file under 100 MB
    commitMaxMB: 95,                          // engine
    threads: 2,                               // engine: x264 threads (the machine is shared; raise it on a free box)
    sheet: { tileW: 270, cols: 6, maxSide: 8000 }, // engine: final/keyframes.jpg (one labelled frame per beat)
  },

  // H: QA thresholds
  qa: {
    syncFrames: 1,                            // H1: every onset within +-1 frame
    onsetRiseDb: 9,                           // H1: a rise of at least 9 dB ...
    onsetWindowMs: [5, 30],                   // ... over the previous 5-30 ms ...
    onsetBandsHz: [[30, 150], [150, 500], [500, 1500], [1500, 4000], [4000, 16000]], // ... in any of these bands
    lowBandFrame: 1024,                       // H1: 1024-sample frames for the 30-150 Hz band
    cueOnsetMaxMs: 33,                        // H1: a cue's onset comes no more than 33 ms after its placement
    stopDropDb: 10,                           // H1: scripted stops drop at least 10 dB ...
    hardCutDropDb: 6,                         // ... (6 dB for hard-cut cues)
    silence: { minSeconds: 1.0, mixBelowDb: -90 }, // H1/E1: fx and music exactly 0, the mix below -90 dBFS
    sii: { fail: 0.8, target: 0.9, frameMs: 32, ratioBandHz: [300, 4000] }, // H1: extended SII per line
    asrMatch: 0.99,                           // H1: flag below a 99% word match
    avSyncPoints: 4,                          // H1: cross-correlate at 4 points ...
    avWindow: 0.6, avSearchMs: 60,            // ... 0.6 s windows, +-60 ms search, each within 1 frame
    audibilityWindow: 2.0, audibilityBandHz: [63, 10000], // H1: within each cue's first 2 s
    clickCheckSeconds: 10,                    // H1: spectrogram of the last 10 s
    layoutTolPx: 1,                           // F6/H1
    minGapPx: 20,                             // series practice (Parts 3-4): phone px between figures that must not touch
    reviewPasses: 4,                          // H2: picture, sound, captions/overlays, first-time viewer + platform specs
    mp4LufsTol: 0.5,                          // Parts 2-4: the MP4's integrated loudness within 0.5 LU of cfg.mix.lufs (the AAC moves it a little)
    audioKbpsTol: 0.1,                        // Parts 2-4: the AAC's measured rate within 10% of cfg.export.audio.bitrate (ABR encoder)
    peakWindow: [0.1, 0.45],                  // E2 (check_sound.py): the scare's loudness is read 0.1-0.45 s after its mark

    grounded: { tol: 0.25, sinkTol: 0.5, sinkSeconds: 0.4 }, // qa `grounded` + npm run probe: feet within 0.25 of the surface below (unless fly/jump/ride/air); no sink deeper than 0.5 for 0.4 s
  },

  // I: thumbnail and cover (1080x1920)
  thumb: {
    concepts: 4,                              // I: 4 concepts from real moments, scored 1-5 on five tests
    feedSizes: [[120, 213], [180, 320]],      // I: check at these sizes
    safe: { x: [60, 1020], y: [240, 1500] },  // I: all text and focal points
    profileCropY: [240, 1680],                // I: TikTok's 3:4 profile crop
    shortsCover: 0.2,                         // I: a Shorts tile with the bottom 20% covered
    lensNarrowDeg: [59, 53],                  // I: example camera-only wrapper (narrow the lens, nudge the aim)
    hook: { words: [2, 3], width: 860, strokeDiv: 15, tracking: -0.02, lineGap: 18, band: { alpha: 0.42, feather: 34 } },
    badge: { colour: '#FFE600', size: 126, pad: [30, 18], radius: 17, border: 8, rotateDeg: 3 },
    ring: { r: 54, stroke: 7, outline: 4 },
    grade: { kneeLuma: 0.48, kneeSlope: 0.45, brightStops: -1, gamma: 1.08, sCurve: 1.1, coolShadows: 0.1, vignette: 0.7,
      topFadeY: 720, bottomFromY: 1520, bottomDarken: 0.55, lift: 0.28, redBleed: 0.25, grainSigma: 4 },
    faceGain: 1.04,                           // I: faces exactly as rendered, only a smooth gain and warmth
    jpg: { maxMB: 2, quality: [84, 95], chroma: '444' },
  },

  // J: upload text and like goals
  upload: {
    titleMaxChars: 60,
    hashtags: 5, descriptionHashtags: [3, 5],
    defaultGoal: '1K',                        // J: if no goal is given
    goalShareOfViews: [0.03, 0.05], goalViewsHours: [48, 72],
    goalGrowth: 1.25,                         // J: next goal = last episode's 48 h likes x 1.25, rounded down to a tier
    goalTiers: [100, 250, 500, 1000, 2500, 5000, 10000],
    maxGoalVsLikes: 2,                        // J: never above 2x the last episode's total likes
    deadlineHours: 72,
  },

  // build-fail rules every format inherits (formats append their own in format.config.ts buildFail)
  // (a format that wants them too spreads them: buildFail: [...core.buildFail, ...its own]; see formats/horror-comedy)
  buildFail: [
    { id: 'captions-spell-script', check: 'captions_spell_script', params: {}, message: 'F3: the caption chunks spell the spoken line exactly, in order.' },
    { id: 'caption-colours', check: 'caption_colours_max', params: { max: 'cfg.captions.maxColoursOnScreen' }, message: 'F3: never more than 2 caption colours on screen at once.' },
    { id: 'music-under-voice', check: 'music_under_voice', params: { range: 'cfg.sound.musicUnderVoiceDb' }, message: 'E1/H1: music 15-20 dB under the voice on every line (except the listed faint beds).' },
    { id: 'one-voice', check: 'one_voice_per_character', params: {}, message: 'D1: each character keeps one locked voice (and one speed when cfg.voices.fitSpeed is false).' },
  ] as any[],
};

export default core;
