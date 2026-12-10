// IN-THIS-TOWN FORMAT PACK: the numbers of formats/in-this-town/rules.md, merged over engine/core.config.ts.
//   cfg = deepMerge(core, this, project.yaml overrides, video.yaml overrides)  (engine/lib/project.ts)
// Objects merge key by key; arrays and values replace. Rule references (A2, A5, ...) point into rules.md;
// "direction" is THE CREATOR'S DIRECTION there, which overrides every rule that conflicts.
import core from '../../engine/core.config.ts';

const format = {
  name: 'in-this-town',
  description: 'Narrated "In this town ..." story shorts: a town rule as the hook, the one kid it goes wrong for, a rival who gets the best of it, a fall, a climb, a return and a fair win, in a bright storybook village.',

  // direction 2 + 6 + A1: one full story per video, told fast (voices at about 1.3x, a cut every 1-2.5 s)
  length: {
    kind: 'short',
    seconds: [50, 180],                       // up to the Shorts ceiling; a twist-only story can run 50-90 s
  },
  pace: {
    narratorWps: [4.2, 7.6],                  // direction 6: measured on the voice samples (am_puck, Kokoro 1.2): 4.6 w/s at tempo 1.06 (~1.2x), 4.9 at 1.14 (~1.3x, the default), 5.3 at 1.23 (~1.4x), 5.7 at 1.32 (~1.5x), 6.6 at 1.54 (~1.75x), 7.4 at 1.76 (~2x)
    maxWps: 8.2,
    beats: [40, 70],
    beatSeconds: [1.2, 5.0],
    ctaExempt: true,
    wordShare: { narrator: 0.6, hero: 0.1, rival: 0.1, crush: 0.08, kind: 0.08, otherMax: 0.04 }, // A1, a guide
  },
  cuts: {
    count: null,                              // no fixed cut count; C2's mean and 4 s change rule still hold
    mainShots: [50, 110],                     // direction 6: a new picture every 1-2.5 s
    maxInserts: 14,
    mainShotSeconds: [0.8, 4],
    insertSeconds: [0.4, 1.0],
  },
  timing: { beatLead: 0.08, lineGap: 0.12, sentenceGap: 0.1, beatTail: 0.08 }, // direction 6: no dead air

  // direction 5: voices stay the same the whole time
  voices: {
    fitSpeed: false,
    tempo: { base: 1.2, factor: [1.06, 1.76] }, // direction 6: every character renders at Kokoro speed 1.2, then voice.tempo (pitch kept): 1.14 = about 1.3x (the default after the creator's "too fast"), 1.32 = 1.5x, 1.76 = 2x real time
    pitchSemitones: [0, 0],
    whisper: { allowed: false },
    allowedFx: ['far'],                       // only for a real source far away (a shout across the meadow)
    fx: { far: 'highpass=f=200,lowpass=f=5200,aecho=0.6:0.5:60:0.18,volume=-4dB' },
  },

  // A5 (cast), B3/B4 (look and decals), F3 (caption colours)
  roles: {
    hero: {
      caption: 'default', look: 'warm rust and brown',
      decals: { set: ['default', 'blink', 'happy', 'sad', 'scared', 'shocked', 'angry', 'deadpan'], locked: false },
      narrates: true, lines: { words: [3, 8] },
      voice: { oneVoice: true, oneSpeed: true, fx: [] },
    },
    rival: {
      caption: 'rival', look: 'royal red and gold, a cape',
      decals: { set: ['default', 'angry', 'shocked', 'sad'], locked: false }, // default = a smirk mouth
      lines: { perEpisode: [4, 7], words: [3, 8] },
      voice: { oneVoice: true, oneSpeed: true, fx: ['far'] },
    },
    crush: {
      caption: 'crush', look: 'lavender and white, a flower crown',
      decals: { set: ['default', 'happy', 'blink', 'sad'], locked: false },
      lines: { perEpisode: [2, 4], words: [3, 8] },
      voice: { oneVoice: true, oneSpeed: true, fx: [] },
    },
    kind: {
      caption: 'kind', look: 'moss green, odd and gentle',
      decals: { set: ['default', 'happy', 'blink'], locked: false }, // never scared or angry
      lines: { perEpisode: [3, 7], words: [3, 9] },
      voice: { oneVoice: true, oneSpeed: true, fx: [] },
    },
    elder: {
      caption: 'elder', look: 'deep blue and gold, a hood and a beard',
      decals: { set: ['default', 'blink', 'shocked'], locked: false },
      lines: { perEpisode: [2, 5], words: [3, 8] },
      voice: { oneVoice: true, oneSpeed: true, fx: ['far'] },
    },
    other: {                                  // classmates and villagers
      caption: 'default', look: 'clear single colours',
      decals: { set: ['default', 'blink', 'happy', 'shocked', 'deadpan'], locked: false },
      lines: { words: [1, 5] }, maxVoices: 6,
      voice: { oneVoice: true, oneSpeed: true, fx: ['far'] },
    },
    creature: {                               // never speaks; sounds are SFX
      caption: null,
      decals: { count: 0, locked: true },     // bead or googly eyes built into the model; blink only
      voice: null,
    },
    narrator: {
      caption: 'default',
      voiceOver: true,                        // A4: the hero tells their own story; the voice-over never lip-syncs
      onScreenShare: 0.6,                     // the hero is on camera in most of their beats
      maxEllipses: 3,
      sameStartGap: 3,
      voice: { oneVoice: true, oneSpeed: true, fx: [] },
    },
  },
  cast: { maxHumanRoles: 14, maxPerShot: 6 }, // A5: the whole class and the town; at most 6 sharp in a shot

  captions: {
    colours: { rival: '#FF6A3D', crush: '#FF8AD0', kind: '#6CFF8A', elder: '#8FD8FF' }, // F3
    styles: {
      rival: { colour: 'rival' },
      crush: { colour: 'crush' },
      kind: { colour: 'kind' },
      elder: { colour: 'elder' },
    },
  },

  // A3: the first 3 seconds
  hook: {
    startsWith: 'In this town',
    maxSeconds: 2.4, maxWords: 10, words: [5, 10],
    narratorStartMax: 0.1,
    endBeforeCut: 0.05,
    cleanSeconds: 1.5,
    swipeWindow: [3, 6],
  },

  // A2: the beat map (share of the runtime). `label:` in video.yaml names a slot; several beats share a slot.
  beatMap: [
    { slot: 'hook', from: 0, to: 0.02, job: '"In this town, [the rule]." The rule in action on frame 1.' },
    { slot: 'hook2', from: 0.02, to: 0.05, job: "The line that makes it the hero's story. A new question, never a restatement." },
    { slot: 'world', from: 0.05, to: 0.16, job: 'The rule at work: the ceremony, the class. Meet the rival, the crush and the kind one.' },
    { slot: 'fall', from: 0.16, to: 0.30, job: "The hero's turn goes wrong in public. The rival gets the best version. The town laughs." },
    { slot: 'low', from: 0.30, to: 0.38, job: 'Sent away, alone. The kind one is the only one who does not laugh.' },
    { slot: 'climb', from: 0.38, to: 0.60, steps: 3, job: 'It cannot do anything; a small win; a real win. Time passes on screen.' },
    { slot: 'change', from: 0.60, to: 0.68, job: 'The transformation: the plant pays off (mark: change).' },
    { slot: 'return', from: 0.68, to: 0.76, job: 'Back in the same place; every reaction flips.' },
    { slot: 'showdown', from: 0.76, to: 0.88, job: 'The challenge, the contest, the win (mark: peak on the winning moment).' },
    { slot: 'peak', at: 0.85, job: 'The winning moment: the loudest sound in the video, after 0.4-0.8 s of near-silence.' },
    { slot: 'payoff', from: 0.88, to: 0.96, job: 'The praise, the crush tries, the hero chooses the kind one. The callback line.' },
    { slot: 'cta', seconds: [3.0, 5.0], job: 'The like-goal line over the end card.' },
  ],

  // A6: the rival and the contest
  contest: {
    fair: true, touches: false,               // nobody is hit, bitten, burned or knocked down; creatures never fight
    meanMoments: [2, 3],                      // the rival is mean in 2-3 small specific moments
    loserBeat: 'one human beat or leaves frame',
  },

  // A7: comedy
  comedy: {
    comedyToHeart: [60, 40],
    laughs: [4, 8],                           // in a three-minute video
    noLaughIn: ['low'], noLaughAfterPeak: 1.0,
    comicSfx: ['boing', 'pop', 'squeak', 'womp', 'bwomp', 'slide.whistle'],
    comicSfxEvery: 15,                        // at most one comic sound every 15 s, right after the funny action
    never: ['bodies', 'being poor', 'family', 'real groups', 'the crush', 'the kind one'],
  },

  // A8: plants and payoffs
  plants: { changePlantShown: 2, identityLock: ['mismatched googly eyes', 'one tooth', 'leaf sprout'], callbackWords: 2, quotableLines: [3, 4] },

  // A10: ending and CTA
  endCard: {
    text: ['[GOAL] LIKES', '= PART 2'],       // "= PART [N+1]" in a series; [GOAL] in yellow
    goalColour: 'key',
    ctaLine: "If this hits [GOAL IN WORDS] likes, I'll tell you what [the creature] did next.",
    ctaWords: [10, 16], ctaSeconds: [3.0, 5.0],
    smallerGoals: ['10K', '5K'],
  },

  // B1/B6: the storybook grade; A10: a soft white freeze on the happy final frame (no red, no ring)
  post: {
    grade: 'storybook',
    grades: {
      storybook: { lift: [0.012, 0.01, 0.006], gamma: [1.02, 1.02, 1.0], gain: [1.04, 1.02, 0.99], sat: 1.16, contrast: 1.02, grain: 0, vignette: 0.25 },
    },
    grain: 0,
    freeze: {
      at: 0.96, seconds: 4.0,                 // hold the happy final frame 3.5-4.5 s
      flashFrames: 4, flash: { rgb: [255, 250, 235], alpha: 0.32 },
      tint: 0, tintRgb: [255, 245, 225], vignette: 0.15,
      punch: 1.06, punchFrames: 60,           // a slow 6% push-in
      ring: null,
      pitchDeg: 0, keepAboveY: 760,
      cardBounce: 0.32, ctaDelay: 0.4,
      belowCard: { darken: 0.25, blurPx: 2, rampFrames: 6, offsetPx: 20, featherPx: 60 },
      hide: ['captions', 'label'],
    },
  },

  // B6: the light moods. All daylight (direction 3): even the low point stays in the sun.
  light: {
    rigs: {
      'day.exterior': { sun: '#fff3de', sunK: 2.8, sky: '#b4dcff', ground: '#86a05a', hemiK: 1.2, top: '#78b6f2', horizon: '#e4f2fc', env: 0.75, exposure: 1.02, fogNear: 170, fogFar: 640 },
      sunset: { fogNear: 140, fogFar: 560 },
    },
  },
  lightMoods: {
    default: 'day.exterior',
    day: { rig: 'day.exterior', grade: 'storybook' },
    golden: { rig: 'sunset', grade: 'sunset' },   // the change and the ride home
    soft: { rig: 'day.exterior', grade: 'sad' },   // the low point: the same sun, a softer grade, never night
    neverNight: true,
  },

  // E1 (direction 7): the background track sits lower than the core's 15-20 dB under the voice.
  sound: { musicUnderVoiceDb: [20, 23], musicPullTo: 20.5, musicLetUpTo: 22.5 },

  // E1: music moods (RMS before the master). `bed` is the music registry mood that plays it.
  // Direction 7: one cue of `story` (the creator's track, a recorded bed) under the whole video; the rest are unused.
  music: {
    moods: {
      story: { bed: 'file:story-bg', level: -33 },               // the creator's track at its own speed, kept low
      village: { bed: 'chill', level: -30 },                     // the light bed under the world and the return (a folk bed is still to build)
      fall: { bed: 'goofy', level: -31, stop: 'dead' },          // the laugh at the hero: short
      sad: { bed: 'sad', level: -32, maxSeconds: 12 },           // the low point
      training: { bed: 'hype', level: -33 },                     // under the climb, low
      wonder: { bed: 'suspense', level: -36, stop: 'dead' },     // the change: a soft pad, then silence before the reveal
      race: { bed: 'hype', level: -29, stop: 'peak' },           // under the showdown; stops dead on the win
      payoff: { bed: 'chill', level: -30, cut: 'last frame' },
    },
    hardCutOn: ['peak', 'change', 'freeze'],
    dropInSoundOnly: false,
  },
  scare: {                                    // the win, not a scare: the peak checks read these
    silence: [0.4, 0.8],
    peakAt: 0.85,
    peakDbfs: -3,
  },

  // E2: the sound palette (SFX library ids from engine/CONTRACTS.md)
  sfxPalette: {
    village: ['birds', 'crowd.murmur', 'crowd.laugh', 'crowd.cheer', 'crowd.gasp', 'bell.big', 'fire.catch', 'step.grass',
      'step.concrete', 'step.wood', 'swish', 'whoosh.short', 'whoosh.long'],    // bell.big: the winning moment (the peak)
    creature: ['egg.crack', 'egg.hatch', 'wing.flap', 'chomp', 'sneeze', 'sparkle', 'squeak', 'pop', 'boing', 'jump', 'land'],
    comedy: ['boing', 'bwomp', 'womp', 'slide.whistle', 'record.scratch', 'pop', 'squeak'],
    stingers: ['sting.comedy', 'sting.sad', 'sting.hype', 'riser'],
    toBuild: [],                              // SFX ids still to build: none (all of the above are in engine/audio/sfx.py)
  },

  // F6: overlays this format uses, and their text
  overlays: {
    use: ['label', 'name_tag', 'corner_pop', 'stamp', 'sfx_caption', 'end_card'],
    text: {
      label: 'IN THIS TOWN...',               // from the first cut after the hook to the end card
      nameTag: '[NAME] – [ONE DRY FACT]',     // once per main character, at most 4 a video
      cornerPops: ['WHAT.'],
      stamps: ['BANISHED.', 'WINNER.'],
      sfxCaptions: ['CRACK.', 'BONG.'],
    },
    limits: { stamp: 2, corner_pop: 2, name_tag: 4 },
    endCard: { minHold: 3.5 },
  },

  // I: the hook style
  thumb: { hook: { line1Colour: 'key', line2Colour: 'default', colours: ['yellow', 'white'] } },

  // J: upload text
  upload: {
    genreLine: 'An animated story for everyone 13 and up.',
    storyLines: 'two lines: the rule and what went wrong; the comeback as a teaser (no spoiler of the final form)',
    titlePatterns: ['In This Town Everyone [Rule]... Except Me', 'My [Thing] Was The Worst In Town (Then This Happened)'],
    genreTags: ['#inthistown', '#story', '#animation', '#shorts'],
  },

  // BUILD-FAIL RULES (Part S), run by the qa stage after the core checks. Core's list comes first. A param whose
  // value starts with 'cfg.' is read from the merged config at check time. See formats/horror-comedy/format.config.ts
  // for the shared checks. This format adds two (engine/qa/checks.py):
  //   hook_starts   { label, text }               the hook beat's first line starts with this text (case-insensitive)
  //   callback_line { hookLabel, ctaLabel, minWords } the last spoken line before the CTA repeats at least minWords of the hook's content words
  // The "nobody is hit" rule (A6) has no automatic check: it is a QA-additions item reviewed on the contact sheet.
  buildFail: [
    ...core.buildFail,
    { id: 'runtime', check: 'runtime_range', params: { range: 'cfg.length.seconds' }, message: 'A1: one full story, up to 180 s, never padded.' },
    { id: 'narrator-pace', check: 'narrator_wps', params: { range: 'cfg.pace.narratorWps', maxBeat: 'cfg.pace.maxWps', roles: ['hero', 'narrator'], except: ['cta'] }, message: 'Direction 6: the narrator runs about 4.2-7.6 words per second (about 1.3x by default, up to 2x), no beat over 8.2.' },
    { id: 'beat-count', check: 'beat_count', params: { range: 'cfg.pace.beats' }, message: 'Direction 6: 40-70 beats.' },
    { id: 'beat-length', check: 'beat_seconds', params: { range: 'cfg.pace.beatSeconds', except: ['hook', 'hook2', 'cta', 'peak'] }, message: 'Direction 6: spoken beats 1.2-5 s (the hook pair is held to A3, the CTA to A10).' },
    { id: 'hook', check: 'hook_seconds', params: { label: 'hook', maxSeconds: 'cfg.hook.maxSeconds', maxWords: 'cfg.hook.maxWords' }, message: 'A3: the hook is at most 2.4 s and 10 words.' },
    { id: 'hook-rule', check: 'hook_starts', params: { label: 'hook', text: 'cfg.hook.startsWith' }, message: 'A3: the first line starts "In this town".' },
    { id: 'callback', check: 'callback_line', params: { hookLabel: 'hook', ctaLabel: 'cta', minWords: 'cfg.plants.callbackWords' }, message: 'A8: the last spoken line before the CTA calls back to the hook.' },
    { id: 'no-digits', check: 'narration_no_digits', params: { roles: ['hero', 'narrator'] }, message: 'D2: the narration has no digits (numbers as words; the captions show digits).' },
    { id: 'cta', check: 'has_cta', params: { label: 'cta', words: 'cfg.endCard.ctaWords' }, message: 'A10: the last beat names the like goal and the next part.' },
    { id: 'end-card', check: 'has_end_card', params: { minHold: 'cfg.overlays.endCard.minHold' }, message: 'A10/F6: "[GOAL] LIKES = PART 2" stays up at least 3.5 s.' },
    { id: 'freeze', check: 'has_freeze', params: { minSeconds: 3.5 }, message: 'A10: the happy final frame holds at least 3.5 s.' },
    { id: 'freeze-last', check: 'freeze_last', params: {}, message: 'A10: nothing after the CTA.' },
    { id: 'shots', check: 'shot_count', params: { main: 'cfg.cuts.mainShots', maxInserts: 'cfg.cuts.maxInserts' }, message: 'Direction 6: 50-110 main shots and at most 14 inserts.' },
    { id: 'locked-creatures', check: 'locked_decals', params: { roles: ['creature'], faceless: ['creature'], allowBlink: true }, message: "A8/B4: a creature's face never changes." },
    { id: 'peak', check: 'peak_loudest', params: { mark: 'peak' }, message: 'E1: the winning moment is the loudest sound in the video.' },
    { id: 'no-whisper', check: 'no_whisper', params: {}, message: 'Direction 5: no whispering.' },
    { id: 'label', check: 'label_present', params: { type: 'label' }, message: 'F6: the label "IN THIS TOWN..." from the first cut after the hook.' },
  ],
};

export default format;
