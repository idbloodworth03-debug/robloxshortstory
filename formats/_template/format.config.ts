// THE BLANK FORMAT PACK: copy formats/_template/ to formats/<niche>/ and fill in what the niche's rules.md says.
// As shipped every key is commented out, so this pack loads as "core rules only" (projects/_smoke uses it).
// cfg = deepMerge(engine/core.config.ts, this, project.yaml overrides, video.yaml overrides): objects merge key by
// key, arrays and values replace. Any core key may be overridden here; the ones a format usually sets are below,
// each with what it means (see formats/horror-comedy/format.config.ts for every one filled in).
// import core from '../../engine/core.config.ts';   // needed only to extend core.buildFail

const format = {
  name: '_template',
  description: 'Blank format pack: core rules only.',

  // A1: length and pace (core default: a 50-60 s Short, narrator 2.5-2.9 w/s, 14-20 beats of 3-6 s)
  // length: { kind: 'short', seconds: [min, max] },
  // pace: { narratorWps: [lo, hi], maxWps: n, beats: [lo, hi], beatSeconds: [lo, hi], ctaExempt: true, wordShare: { narrator: 0.75 } },
  // cuts: { count: [lo, hi] | null, mainShots: [lo, hi], maxInserts: n, mainShotSeconds: [lo, hi], insertSeconds: [lo, hi] },
  // timing: { beatLead: s, lineGap: s, sentenceGap: s, beatTail: s },

  // D: voices (core: per-line speed fitting and the whisper allowed)
  // voices: { fitSpeed: false, pitchSemitones: [0, 0], whisper: { allowed: false }, allowedFx: ['wall', 'phone'], fx: { name: 'ffmpeg filter chain' } },

  // A5 + B3/B4 + F3: the roles this format uses (cast entries name one in `role:`)
  // roles: {
  //   hero: { caption: 'default', look: 'dark and muted', decals: { set: ['default', 'blink', 'scared', 'deadpan'], locked: false },
  //           props: ['phone'], narrates: true, voice: { oneVoice: true, oneSpeed: true, fx: [] } },
  //   <role>: { caption: '<style name>', look: '...', decals: { count: 1, locked: true, blink: false }, lines: { perEpisode: [3, 4], words: [5, 6] }, voice: { ... } },
  //   narrator: { caption: 'default', voiceOver: true, onScreenShare: 0.33, maxEllipses: 3, sameStartGap: 3, voice: { ... } },
  // },
  // cast: { maxHumanRoles: n, maxPerShot: n },

  // F3: caption colours and styles the roles use (core: default white, key yellow, danger red)
  // captions: { colours: { <name>: '#RRGGBB' }, styles: { <name>: { colour: '<name>', italic: true, jitterPx: [2, 3], jitterEveryFrames: 2, scale: 1 } } },

  // A3: the first seconds
  // hook: { maxSeconds: s, maxWords: n, words: [lo, hi], narratorStartMax: s, endBeforeCut: s, cleanSeconds: s, swipeWindow: [3, 6] },

  // A2: the beat map; video.yaml beats name a slot with `label:`
  // beatMap: [ { slot: 'hook', from: 0, to: 0.025, job: '...' }, { slot: 'peak', at: 0.85, job: '...' }, ... ],

  // the niche's own blocks (A6-A10): an antagonist, comedy timing, plants, ending types, the end card
  // threat: { movesOnScreen: false, touches: false, minGapPx: 20, ... },
  // comedy: { window: [0.17, 0.72], every: [2, 5], ... },
  // plants: { ruleListHold: 4.0, ... },
  // cliffhangerTypes: ['...'],
  // endCard: { text: ['[GOAL] LIKES', '= PART [N+1]'], goalColour: 'key', ctaLine: '...', ctaWords: [10, 13], ctaSeconds: [4.0, 4.5] },

  // B1/B6 mood, C5: the default grade and the freeze (core: grade 'neutral'; freeze defaults in core post.freeze)
  // post: { grade: 'neutral', freeze: { seconds: 4.5, flashFrames: 3, flash: { rgb: [200, 0, 0], alpha: 0.6 }, punch: 1.2, punchFrames: 8, ... } },
  // lightMoods: { default: '<rig>', <mood>: { background: '#...', fog: {...}, hemi: {...}, practical: {...}, fill: {...}, rim: {...} } },

  // E1/E2: music moods (each plays a registry mood as its `bed`), the big moment, the sound palette
  // music: { moods: { <name>: { bed: 'dread', level: -30, stop: 'dead' } }, hardCutOn: ['hit', 'freeze'], dropInSoundOnly: true },
  // scare: { silence: [1.0, 1.2], peakAt: 0.85, peakDbfs: -2, stinger: { ... } },
  // sfxPalette: { <family>: ['sfx.id', ...] },

  // F6: overlays used and their text patterns (core fixes sizes and positions)
  // overlays: { use: ['label', 'tally', 'end_card'], text: { label: '[SERIES] – PART [N]' } },

  // I and J: the thumbnail hook style and the upload text
  // thumb: { hook: { line1Colour: 'danger', line2Colour: 'default', line1Scale: 1.18 } },
  // upload: { genreLine: '...', storyLines: '...', titlePatterns: ['...'], genreTags: ['#...'] },

  // QA: build-fail rules, run after the core checks. A param 'cfg.a.b' is read from the merged config.
  // Leave it out to keep core's list; to add rules, keep core's: buildFail: [...core.buildFail, { id, check, params, message }],
};

export default format;
