// SCI-FI-SHORT FORMAT PACK: the numbers of formats/sci-fi-short/rules.md, merged over engine/core.config.ts.
//   cfg = deepMerge(core, this, project.yaml overrides, video.yaml overrides)  (engine/lib/project.ts)
// Objects merge key by key; arrays and values replace. Rule references (A2, A5, ...) point into rules.md;
// "direction" is THE CREATOR'S DIRECTION there, which overrides every rule that conflicts.
import core from '../../engine/core.config.ts';

const format = {
  name: 'sci-fi-short',
  description: 'Narrated one-minute science-fiction mystery shorts: an impossible thing arrives over an ordinary blocky town, one kid reads the clue nobody else can, a plan against the clock, and a twist that opens Part 2.',

  // direction 1 + 2: one complete sci-fi story in about a minute to a minute and a half
  length: {
    kind: 'short',
    seconds: [55, 95],                        // direction 1: "around a minute - minute thirty", the end card included
  },
  pace: {
    narratorWps: [4.2, 7.6],                  // the same narrator speed as in-this-town (am_adam, Kokoro 1.2, tempo 1.14 ~ 1.3x): 4.9 w/s measured there
    maxWps: 8.2,
    beats: [22, 40],                          // A1: 2-3 s a beat
    beatSeconds: [1.2, 5.0],
    ctaExempt: true,
    wordShare: { narrator: 1.0 },             // direction 3: only the narrator speaks
  },
  cuts: {
    count: null,
    mainShots: [28, 70],                      // A1: a new picture every 1-2.5 s
    maxInserts: 10,
    mainShotSeconds: [0.8, 4],
    insertSeconds: [0.4, 1.0],
  },
  timing: { beatLead: 0.08, lineGap: 0.12, sentenceGap: 0.1, beatTail: 0.08 }, // no dead air

  // direction 3 + 4: one voice, the narrator's, the same all the way through
  voices: {
    fitSpeed: false,
    tempo: { base: 1.2, factor: [1.06, 1.76] }, // Kokoro speed 1.2, then voice.tempo 1.14 (about 1.3x, pitch kept), as in the last two series
    pitchSemitones: [0, 0],
    whisper: { allowed: false },
    allowedFx: [],
    fx: {},
  },

  // A5 (cast), B3/B4 (look and decals), F3 (caption colours). Only the narrator has lines (direction 3);
  // everyone else acts. A quoted line from another character is read by the narrator ("He said, '...'").
  roles: {
    hero: {
      caption: 'default', look: 'one strong warm colour that reads at night (rust, mustard, teal)',
      decals: { set: ['default', 'blink', 'happy', 'sad', 'scared', 'shocked', 'angry', 'deadpan'], locked: false },
      narrates: true, lines: { words: [3, 14] },
      voice: { oneVoice: true, oneSpeed: true, fx: [] },
    },
    ally: {                                   // the one who believes the hero
      caption: null, look: 'a bright contrast to the hero',
      decals: { set: ['default', 'happy', 'blink', 'shocked', 'scared'], locked: false },
      lines: { perEpisode: [0, 0] },
      voice: null,
    },
    authority: {                              // the grown-up in charge with the wrong plan
      caption: null, look: 'a formal colour and a hat or chain of office',
      decals: { set: ['default', 'blink', 'shocked', 'angry', 'scared'], locked: false },
      lines: { perEpisode: [0, 0] },
      voice: null,
    },
    mentor: {                                 // the source of the plant (the code, the tool, the old story)
      caption: null, look: 'soft greys and one keepsake colour',
      decals: { set: ['default', 'blink', 'happy'], locked: false },
      lines: { perEpisode: [0, 0] },
      voice: null,
    },
    visitor: {                                // whoever or whatever comes out of the impossible thing
      caption: null, look: 'a suit or uniform with one glowing trim colour; nothing from a known franchise',
      decals: { set: ['default', 'blink', 'happy', 'deadpan'], locked: false },
      lines: { perEpisode: [0, 0] },
      voice: null,
    },
    other: {                                  // townsfolk
      caption: null, look: 'clear single colours',
      decals: { set: ['default', 'blink', 'happy', 'shocked', 'scared'], locked: false },
      lines: { perEpisode: [0, 0] }, maxVoices: 0,
      voice: null,
    },
    creature: { caption: null, decals: { count: 0, locked: true }, voice: null },
    narrator: {
      caption: 'default',
      voiceOver: true,                        // A4: the hero tells it; the voice-over never lip-syncs
      onScreenShare: 0.5,
      maxEllipses: 2,
      sameStartGap: 3,
      voice: { oneVoice: true, oneSpeed: true, fx: [] },
    },
  },
  cast: { maxHumanRoles: 12, maxPerShot: 6 },

  captions: {
    colours: { signal: '#7FF3FF' },           // F3: the decoded signal (letters, the code word) in cyan
    styles: { signal: { colour: 'signal' } },
  },

  // A3: the first 3 seconds
  hook: {
    startsWith: 'In this town',               // direction 5: the channel's opening; the impossible thing in one line
    maxSeconds: 2.4, maxWords: 10, words: [5, 10],
    narratorStartMax: 0.1,
    endBeforeCut: 0.05,
    cleanSeconds: 1.5,
    swipeWindow: [2, 5],
  },

  // A2: the beat map (share of the runtime). `label:` in video.yaml names a slot; several beats share a slot.
  beatMap: [
    { slot: 'hook', from: 0, to: 0.03, job: '"In this town, [the normal thing]." The normal world on frame 1.' },
    { slot: 'hook2', from: 0.03, to: 0.07, job: 'The impossible thing arrives. A new picture, never a restatement.' },
    { slot: 'anomaly', from: 0.07, to: 0.18, job: 'It grows or repeats. The grown-ups explain it away, then panic the wrong way.' },
    { slot: 'clue', from: 0.18, to: 0.32, job: 'Only the hero notices the pattern. The plant: the skill or object that lets them read it.' },
    { slot: 'decode', from: 0.32, to: 0.42, job: 'The clue decoded, step by step on screen. The real danger, said plainly (mark: reveal).' },
    { slot: 'stakes', from: 0.42, to: 0.52, job: 'Nobody listens but the ally. The clock: when it happens and what it hits.' },
    { slot: 'plan', from: 0.52, to: 0.70, job: 'The plan with what the town already has; the town joins one by one (the flip).' },
    { slot: 'climax', from: 0.70, to: 0.84, job: 'It arrives. The plant pays off at the last second (mark: peak).' },
    { slot: 'peak', at: 0.80, job: 'The moment it turns or lands: the loudest sound, after 0.4-0.8 s of near-silence.' },
    { slot: 'twist', from: 0.84, to: 0.95, job: 'The reveal that changes what it all meant; one line of what the visitor says.' },
    { slot: 'cta', seconds: [3.0, 5.0], job: 'The like-goal line over the end card, asking the twist\'s question.' },
  ],

  // A6: the threat is a thing, never a villain; nobody is hurt
  threat: { villain: false, hurt: false, solvedBy: 'the plant', townHelps: true },

  // A7: tone
  comedy: {
    comedyToHeart: [25, 75],
    laughs: [1, 3],                           // dry lines only, never in the climax or the twist
    noLaughIn: ['climax', 'twist'], noLaughAfterPeak: 2.0,
    comicSfx: [],                             // no comic sounds in this format
    comicSfxEvery: 0,
    never: ['bodies', 'being poor', 'family', 'real groups', 'real disasters'],
  },

  // A8: plants and payoffs
  plants: { plantShown: 2, paysOffAt: 'climax', quotableLines: [2, 3] },

  // A10: ending and CTA
  endCard: {
    text: ['[GOAL] LIKES', '= PART 2'],
    goalColour: 'key',
    ctaLine: "If this hits [GOAL IN WORDS] likes, I'll tell you [the question the twist opens].",
    ctaWords: [10, 16], ctaSeconds: [3.0, 5.0],
    smallerGoals: ['10K', '5K'],
  },

  // B1/B6: the moonlit grade; A10: a cool white flash on the twist frame and a slow push-in
  post: {
    grade: 'moonlit',
    grades: {
      moonlit: { lift: [0.006, 0.012, 0.03], gamma: [1.0, 1.01, 1.04], gain: [1.03, 1.0, 1.0], sat: 1.1, contrast: 1.06, grain: 0, vignette: 0.32 },
      glow: { lift: [0.01, 0.012, 0.022], gamma: [1.02, 1.02, 1.03], gain: [1.05, 1.02, 1.0], sat: 1.14, contrast: 1.04, grain: 0, vignette: 0.26 },
      daylight: { lift: [0.01, 0.01, 0.008], gamma: [1.02, 1.02, 1.01], gain: [1.03, 1.02, 1.0], sat: 1.12, contrast: 1.03, grain: 0, vignette: 0.22 },   // a story that starts by day (Nine Hours)
      firesky: { lift: [0.016, 0.008, 0.004], gamma: [1.0, 1.0, 1.02], gain: [1.1, 0.99, 0.9], sat: 1.16, contrast: 1.07, grain: 0, vignette: 0.34 },   // the sky on fire: the climax of an impact story
    },
    grain: 0,
    freeze: {
      at: 0.96, seconds: 4.0,
      flashFrames: 4, flash: { rgb: [220, 245, 255], alpha: 0.3 },
      tint: 0, tintRgb: [225, 240, 255], vignette: 0.2,
      punch: 1.06, punchFrames: 60,
      ring: null,
      pitchDeg: 0, keepAboveY: 760,
      cardBounce: 0.32, ctaDelay: 0.4,
      belowCard: { darken: 0.25, blurPx: 2, rampFrames: 6, offsetPx: 20, featherPx: 60 },
      hide: ['captions', 'label'],
    },
  },

  // B6: the light moods. Night, but readable: a bright moon, warm windows and lanterns (never horror-dark).
  light: {
    rigs: {
      'night.exterior': { moon: '#bcd4ff', moonK: 1.5, sky: '#4a6aa8', ground: '#1a2238', hemiK: 1.05, top: '#0b1430', mid: '#172a55', horizon: '#2c4672', stars: 900, env: 0.55, exposure: 1.12, fogNear: 110, fogFar: 380 },   // fog takes the horizon colour; far < the camera's 400
    },
  },
  lightMoods: {
    default: 'night.exterior',
    night: { rig: 'night.exterior', grade: 'moonlit' },
    glow: { rig: 'night.exterior', grade: 'glow' },    // the climax and the twist: the ship's light on everything
    day: { rig: 'day.exterior', grade: 'daylight' },   // a story that starts by day; the core 'sunset' grade for late afternoon
    firesky: { rig: 'night.exterior', grade: 'firesky' },
    neverHorror: true,
  },

  // E1: the creator's background track, low under the voice (as in in-this-town)
  sound: { musicUnderVoiceDb: [20, 23], musicPullTo: 20.5, musicLetUpTo: 22.5 },
  music: {
    moods: {
      story: { bed: 'file:story-bg', level: -33 },   // direction 4: the same track as the last series, at its own speed
      tension: { bed: 'suspense', level: -34 },      // only if the creator asks for a second bed
    },
    hardCutOn: ['peak', 'freeze'],
    dropInSoundOnly: false,
  },
  scare: {                                    // the peak checks read these (the landing, not a scare)
    silence: [0.4, 0.8],
    peakAt: 0.8,
    peakDbfs: -3,
  },

  // E2: the sound palette (SFX library ids from engine/CONTRACTS.md)
  sfxPalette: {
    night: ['crickets', 'wind.ash', 'crowd.murmur', 'crowd.gasp', 'step.grass', 'step.wood', 'fire.catch', 'door.creak'],
    signal: ['signal.blip', 'scanner.chirp', 'radio.static'],
    ship: ['ship.hum', 'rumble', 'whoosh.long', 'hit.slam', 'hatch.hiss', 'riser', 'bell.big'],
    stingers: ['sting.hype', 'riser'],
    toBuild: ['crickets', 'signal.blip', 'ship.hum', 'rumble', 'hatch.hiss'],
  },

  // F6: overlays this format uses, and their text
  overlays: {
    use: ['label', 'name_tag', 'stamp', 'sfx_caption', 'end_card'],
    text: {
      label: 'IN THIS TOWN...',
      nameTag: '[NAME] – [ONE DRY FACT]',     // at most 3 a video
      stamps: ['[THE DECODED WORD].'],        // the decoded clue, in signal cyan
      sfxCaptions: ['HMMMMM.', 'BOOM.'],
    },
    limits: { stamp: 2, corner_pop: 0, name_tag: 3 },
    endCard: { minHold: 3.5 },
  },

  // I: the hook style
  thumb: { hook: { line1Colour: 'key', line2Colour: 'default', colours: ['yellow', 'white'] } },

  // J: upload text
  upload: {
    genreLine: 'An animated sci-fi story for everyone 13 and up.',
    storyLines: 'two lines: the impossible thing and the clue only the hero could read; the twist as a question, never answered',
    titlePatterns: ['In This Town There Was One [Normal Thing]. Then [Impossible Thing].', 'Only I Could Read [The Signal]'],
    genreTags: ['#scifi', '#inthistown', '#story', '#animation', '#shorts'],
  },

  // BUILD-FAIL RULES (Part S), run by the qa stage after the core checks. A param whose value starts with 'cfg.' is
  // read from the merged config at check time. Shared checks: see formats/horror-comedy/format.config.ts.
  buildFail: [
    ...core.buildFail,
    { id: 'runtime', check: 'runtime_range', params: { range: 'cfg.length.seconds' }, message: 'Direction 1: about a minute to a minute and a half (55-95 s).' },
    { id: 'narrator-pace', check: 'narrator_wps', params: { range: 'cfg.pace.narratorWps', maxBeat: 'cfg.pace.maxWps', roles: ['hero', 'narrator'], except: ['cta'] }, message: 'A1: the narrator runs 4.2-7.6 words per second, no beat over 8.2.' },
    { id: 'beat-count', check: 'beat_count', params: { range: 'cfg.pace.beats' }, message: 'A1: 22-40 beats.' },
    { id: 'beat-length', check: 'beat_seconds', params: { range: 'cfg.pace.beatSeconds', except: ['hook', 'hook2', 'cta', 'peak'] }, message: 'A1: spoken beats 1.2-5 s.' },
    { id: 'hook', check: 'hook_seconds', params: { label: 'hook', maxSeconds: 'cfg.hook.maxSeconds', maxWords: 'cfg.hook.maxWords' }, message: 'A3: the hook is at most 2.4 s and 10 words.' },
    { id: 'hook-rule', check: 'hook_starts', params: { label: 'hook', text: 'cfg.hook.startsWith' }, message: 'Direction 5: the first line starts "In this town".' },
    { id: 'narrator-only', check: 'only_roles_speak', params: { roles: ['hero', 'narrator'] }, message: 'Direction 3: nobody but the narrator has a line.' },
    { id: 'no-digits', check: 'narration_no_digits', params: { roles: ['hero', 'narrator'] }, message: 'D2: numbers as words in the narration.' },
    { id: 'cta', check: 'has_cta', params: { label: 'cta', words: 'cfg.endCard.ctaWords' }, message: 'A10: the last beat names the like goal and asks the twist\'s question.' },
    { id: 'end-card', check: 'has_end_card', params: { minHold: 'cfg.overlays.endCard.minHold' }, message: 'A10/F6: "[GOAL] LIKES = PART 2" stays up at least 3.5 s.' },
    { id: 'freeze', check: 'has_freeze', params: { minSeconds: 3.5 }, message: 'A10: the twist frame holds at least 3.5 s.' },
    { id: 'freeze-last', check: 'freeze_last', params: {}, message: 'A10: nothing after the CTA.' },
    { id: 'shots', check: 'shot_count', params: { main: 'cfg.cuts.mainShots', maxInserts: 'cfg.cuts.maxInserts' }, message: 'A1: 28-70 main shots and at most 10 inserts.' },
    { id: 'locked-creatures', check: 'locked_decals', params: { roles: ['creature'], faceless: ['creature'], allowBlink: true }, message: "B4: a creature's face never changes." },
    { id: 'peak', check: 'peak_loudest', params: { mark: 'peak' }, message: 'E1: the landing (or turn) is the loudest sound in the video.' },
    { id: 'no-whisper', check: 'no_whisper', params: {}, message: 'Direction 4: no whispering.' },
    { id: 'label', check: 'label_present', params: { type: 'label' }, message: 'F6: the label "IN THIS TOWN..." from the first cut after the hook.' },
  ],
};

export default format;
