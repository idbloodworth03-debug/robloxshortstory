// CORE CONFIG: every fixed number from docs/core-rules.md, in one place. Every video in every niche starts here.
// A format pack (formats/<name>/format.config.ts) overrides any of these keys; project.yaml and video.yaml can
// override them again under `overrides:`. Objects merge key by key; arrays and plain values are replaced.
// Nobody retypes a number: code reads it from the merged config (resolved.json -> cfg).
//
// Units: seconds, pixels at the export size (1080x1920 for 9:16), three.js units (a standard figure is 5.25 tall),
// dB / LUFS / dBTP for sound. Ranges are [min, max]. Rule references (B2, F1, ...) point into docs/core-rules.md.
// SKELETON: the key names are fixed (engine code reads them); the values are being checked against the rules.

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
    },
  },

  // picture format
  video: {
    fps: 30,
    aspect: '9:16',                           // default; formats may allow '16:9' (long videos)
    sizes: { '9:16': [1080, 1920], '16:9': [1920, 1080] },
    preview: { scale: 0.5, fps: 15, quality: 'draft' }, // the preview stage: 540x960 drafts
  },

  // runtime and pacing defaults (Shorts); formats override
  length: {
    kind: 'short',                            // 'short' | 'long'
    seconds: [50, 60],                        // Shorts default 50-60 s
    long: { seconds: [60, 600], aspects: ['16:9', '9:16'] }, // used only when a format sets kind: 'long'
  },
  pace: {
    narratorWps: [2.5, 2.9],                  // words per second per spoken beat
    maxWps: 3.0,
    beats: [14, 20],
    beatSeconds: [3, 6],
  },
  cuts: {
    meanShot: 2.25,                           // C2: average shot length (s)
    maxShot: 4.5,                             // C2: longest shot without a visible change
    changeEvery: 4.0,                         // shots over this need a visible change near 60%
  },

  // how beats and lines are laid out on the timeline (engine/lib/timeline.ts)
  timing: {
    beatLead: 0.03,                           // first line starts this long after its beat
    lineGap: 0.35,                            // default pause between two lines in a beat
    sentenceGap: 0.35,                        // pause between sentences inside one line (audio stage joins them)
    beatTail: 0.3,                            // silence after a beat's last line
    silentBeat: 1.0,                          // length of a beat with no lines and no `dur`
    estimateWps: 2.7,                         // estimate before the audio stage measures the lines
    beatMovedWarn: 0.3,                       // the audio stage reports beats that moved more than this (s)
  },

  // B2: renderer
  render: {
    pixelRatio: 1,
    antialias: true,
    msaa: 4,                                  // HalfFloat render target samples
    toneMapping: 'ACESFilmic',
    exposure: { default: 1.25, range: [1.0, 1.4] },
    shadows: { type: 'PCFSoft', mapSize: [1024, 2048], keyMapSize: 4096, bias: [-0.002, -0.0002], normalBias: [0.005, 0.02] },
    internalScale: 1.0,                       // may drop to 0.75 for speed, then upscale + unsharp
    unsharp: { amount: [0.3, 0.35] },
    intermediate: { codec: 'libx264', preset: 'medium', crf: 14, pixFmt: 'yuv420p' },
    workers: { max: 6 },                      // CPU cores - 1, at most this many
    gpu: 'auto',                              // 'auto' tries GPU WebGL first, falls back to SwiftShader
    draft: { shadowMapSize: 1024, msaa: 0, motionBlur: false, dof: true, bloom: true }, // preview quality
  },

  // B2 finishing + C4 edit effects
  post: {
    dof: { aperture: { wide: [0.0004, 0.0007], close: [0.0009, 0.0016], macro: [0.003, 0.004] }, maxblur: [0.004, 0.014] },
    bloom: { strength: [0.35, 0.55], radius: [0.45, 0.55], threshold: [0.82, 0.95], bright: { strength: [0.25, 0.35], threshold: [1.0, 1.2] } },
    vignette: { from: 0.35, alpha: [0.5, 0.6] },
    grain: 0.06,                              // mono, ±0.06 x 255, new seed per frame (mulberry32)
    motionBlur: { shutterDeg: 180, subframes: { hold: 1, normal: [2, 4], snap: [5, 12] } },
    grades: {},                               // per-mood colour grades, filled from the rules / formats
    punchIn: { scale: [1.08, 1.2], frames: [3, 5] },
    shake: { small: { px: 9, frames: 8 }, big: { px: 24, frames: 12 } },
    freeze: { flashFrames: 3, tint: 0.18, punch: 1.2, punchFrames: 8 },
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
    scale: [0.85, 1.15],
    hairScale: 1.06,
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
    swapOnCutOnly: false,                     // formats may require decal swaps only on cuts
  },

  // B5: sets (units)
  set: {
    doors: { entry: [3.8, 7.8], interior: [3.0, 7.2], closet: [3.0, 7.4] },
    wallHeight: 9.5,
    wall: { roughness: 0.92 },
    floor: { roughness: 0.35, envIntensity: [0.5, 0.6] },
    metal: { color: '#c29a45', metalness: 0.95, roughness: 0.28, envIntensity: [2.0, 4.0] },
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
  },

  // C1/C2: camera and shot grammar
  camera: {
    fov: { xcu: 30, cu: 35, mcu: 40, medium: 45, wide: 55, insert: 35 },
    eyeHeight: 4.6,
    handheld: { amp: 0.03, speed: 1 },
  },

  // C3: acting
  acting: {
    anticipation: [0.08, 0.15],               // s of counter-move before a big move
    overshoot: [0.05, 0.12],                  // fraction past the target before settling
    idleBreath: { period: [3.0, 4.0], amp: 0.02 },
    blink: { every: [2.5, 5.0], dur: 0.11 },
  },

  // D: voices and the line chain
  voices: {
    engine: 'kokoro',                         // Kokoro v1.0 (kokoro-onnx), en-us, 24 kHz
    sampleRate: 24000,
    lang: 'en-us',
    speed: { default: 1.0, cap: 1.35, bisectSteps: 6 },
    oneVoicePerCharacter: true,               // one voice, one speed, one level per character
    chain: { sampleRate: 48000, highpassHz: 75, compressAboveRmsDb: 4, lufs: -16.2, truePeak: -5, levelTolLu: 0.01 },
    fx: {                                     // named voice effects (ffmpeg filter chains); formats may add more
      wall: 'lowpass=f=3000:poles=2',
      phone: 'highpass=f=300,lowpass=f=3400,acompressor=threshold=-18dB:ratio=3',
      device: 'highpass=f=500,lowpass=f=2800,acrusher=bits=10:mix=0.25',
    },
    pitchSemitones: [-4, 4],
    whisper: { shares: [0.55, 0.5, 0.45, 0.4, 0.35, 0.3, 0.25, 0.2] },
  },

  // E: sound, music, mix
  sound: {
    sampleRate: 48000,
    hardCutFadeMs: [5, 10],
    cueRampSamples: 12,
    musicUnderVoiceDb: [15, 20],
    fxUnderVoiceDb: 17,
    duckRamp: 0.1,
    audibilityDb: 6,
  },
  mix: {
    lufs: -14,
    lufsTol: 0.5,
    truePeakWav: -1.5,
    truePeakMp4: -1.0,
    lra: 1.5,
    limiterMaxDb: 2,
  },

  // F1: safe zones per aspect (pixels at export size)
  safeZone: {
    '9:16': { x: [80, 920], y: [160, 1420], captionBand: [1150, 1270] },
    '16:9': { x: [96, 1824], y: [64, 980], captionBand: [860, 960] },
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
    pop: [0.8, 0.93, 1.05, 1.0],
    chunk: { maxWords: 3, maxChars: 14 },
    useDigits: true,
    minFrames: 8,
    earlyFrames: 1,
    pushFrames: 3,
    lateFrames: 3,
    lastHold: 0.15,
    maxColoursOnScreen: 2,
    colours: { default: '#FFFFFF', key: '#FFE600', danger: '#FF2E2E' }, // roles add theirs in the format
  },
  // F5: sound captions
  sfxCaptions: { scale: [1.34, 1.48], colour: '#FF2E2E', stroke: 12, shadow: 6, punch: [1.12, 1.0], punchFrames: 3, x: 500, y: [760, 940], hold: 0.5, countedHoldFrames: 10 },

  // F6: overlays (positions at 1080x1920)
  overlays: {
    palette: ['#FFFFFF', '#FFE600', '#FF2E2E', '#3DFF6E', '#B58CFF'],
    label: { size: 38, stroke: 5, capsY: 200, fade: 0.25 },
    tally: { size: 38, colour: '#FF2E2E', right: 920, capsY: 284 },
    readout: { size: 56, left: 84, capsY: 300 },
    progress: { r: 25, gap: 92, y: 352 },
    cornerPop: { size: 72, colour: '#FF2E2E', right: 920, capsY: 1040 },
    stamp: { from: 1.7, dur: 0.13, tilt: -8, scale: 0.66, flyDur: 0.27 },
    nameTag: { box: [200, 140], fill: 0.8, outline: 3, radius: 20, arrow: [34, 40], maxRight: 920, bounce: 0.3 },
    chat: { width: 760, radius: 28, gap: 18, size: 44 },
    list: { size: 56, gap: 20 },
    endCard: { box: [830, 560], radius: 44, fill: 0.59, outline: 3, outlineAlpha: 0.27, centre: [500, 995], heart: { size: 96, y: 785, pulse: 0.12, hz: 1.25, colour: '#FF4060' }, lines: { size: 174, stroke: 12, shadow: 6, y: [973, 1167], maxWidth: 780 }, pulse: 0.012, bounce: 0.32, minHold: 4.5 },
  },

  // G: export
  export: {
    video: { codec: 'libx264', preset: 'medium', crf: 20, maxrate: '11M', bufsize: '22M', profile: 'high', pixFmt: 'yuv420p', colour: 'bt709' },
    audio: { codec: 'aac', bitrate: '320k', sampleRate: 48000, channels: 2 },
    maxMB: 100,
    commitMaxMB: 95,
  },

  // H: QA thresholds
  qa: {
    syncFrames: 1,
    onsetRiseDb: 9,
    stopDropDb: 10,
    silence: { minSeconds: 1.0, mixBelowDb: -90 },
    sii: { fail: 0.8, target: 0.9 },
    asrMatch: 0.99,
    avSyncPoints: 4,
    layoutTolPx: 1,
    minGapPx: 20,                             // phone px between figures that must not touch
  },

  // build-fail rules every format inherits (formats append their own in format.config.ts buildFail)
  buildFail: [] as any[],
};

export default core;
