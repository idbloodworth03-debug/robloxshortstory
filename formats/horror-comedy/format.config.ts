// HORROR-COMEDY FORMAT PACK: the numbers of formats/horror-comedy/rules.md, merged over engine/core.config.ts.
//   cfg = deepMerge(core, this, project.yaml overrides, video.yaml overrides)  (engine/lib/project.ts)
// Objects merge key by key; arrays and values replace. Rule references (A2, C5, E1, ...) point into rules.md;
// "direction" is MY DIRECTION FROM PART 2 ON, which overrides every rule that conflicts. "Parts 2-4" marks a
// number taken from the finished episodes (series/dont-open-the-door/ep0N/src/data.py), not from a written rule.
import core from '../../engine/core.config.ts';

const format = {
  name: 'horror-comedy',
  description: 'Vertical horror-comedy shorts: an anxious deadpan narrator, a fearless friend who breaks the rules, a threat shown only in parts, a blue-black night, a dead silence before the biggest scare, and a freeze on the danger with a like-goal card.',

  // direction 2: slower pacing (replaces A1's runtime, word-count, pace, beat-count and cut-rate numbers)
  length: {
    kind: 'short',
    seconds: [0, 75],                         // up to about 75 s, never padded (no minimum); an approved exception goes in the video's overrides (Part 3 ran 86 s)
  },
  pace: {
    narratorWps: [2.5, 2.9],                  // the narrator runs about 2.5-2.9 words per second ...
    maxWps: 3.0,                              // ... no beat over 3.0
    beats: [14, 20],                          // about 14-20 beats
    beatSeconds: [3, 6],                      // spoken beats about 3-6 s, one new fact or event per beat
    ctaExempt: true,
    wordShare: { narrator: 0.75, friend: 0.13, threat: 0.1, adultMax: 0.08 }, // A1, a guide (the direction dropped the totals)
  },
  cuts: {
    count: null,                              // the direction replaced the cut-rate numbers: no fixed cut count (C2's mean, range and 4 s change rule still hold)
    mainShots: [12, 20],                      // S build-fail: main shots (camera setups)
    maxInserts: 2,                            // S build-fail
    mainShotSeconds: [1.5, 6],                // A1
    insertSeconds: [0.4, 1.0],                // A1/A7
  },
  timing: {                                   // Parts 2-4 (ep04/src/data.py: GAP 0.4, lead 0.3, tails 0.35-0.6): "real pauses between sentences"
    beatLead: 0.3,
    lineGap: 0.4,
    sentenceGap: 0.4,
    beatTail: 0.5,
  },

  // direction 4: voices stay the same the whole time
  voices: {
    fitSpeed: false,                          // one speed per character, never fitted per line
    pitchSemitones: [0, 0],                   // no pitch shifts
    whisper: { allowed: false },              // no whispering
    allowedFx: ['wall', 'phone'],             // only where a voice comes from: a light muffle through a wall, or a phone for a real person on a phone
    fx: { bright: 'highpass=f=120,treble=g=3' }, // D1: the friend's voice, filtered with exactly this
  },

  // A5 (cast), B3/B4 (look and decals), F3 (caption colours), D1 + direction (voices)
  roles: {
    hero: {
      caption: 'default',                     // white, one coloured key chunk per sentence (F3)
      look: 'dark and muted',                 // B3
      decals: { set: ['default', 'blink', 'scared', 'deadpan'], locked: false }, // B4: drawn in advance
      props: ['phone'],                       // A5: its glow or flashlight is their key light
      narrates: true,                         // A4: the hero is the first-person narrator (voice-over, no lip-sync)
      voice: { oneVoice: true, oneSpeed: true, fx: [] },
    },
    friend: {
      caption: 'friend',                      // F3: the whole chunk green, for the whole series
      look: 'loud and warm',
      decals: { count: 1, locked: true, blink: false }, // B4/C3: exactly one decal (one big grin), no blinks, no swaps
      lines: { perEpisode: [3, 4], words: [5, 6], maxCatchphrases: 1 }, // A5
      voice: { oneVoice: true, oneSpeed: true, fx: ['bright'] },
    },
    threat: {
      caption: 'threat',                      // F3: disguised voice purple italic with jitter ...
      whisperCaption: 'threatWhisper',        // ... close whisper red italic 90% (pre-direction; the direction allows no whisper)
      look: 'desaturated with one dark element', // B3; matte plastic (figure.material.matte)
      decals: { count: 0, locked: true },     // B4: none unless the bible gives it one
      lines: { words: [5, 7] },               // A6: short, polite, too calm
      voice: { copies: 'exact', allowedFx: ['wall', 'phone'], neverFaster: true }, // direction 4, D2: never speed it up
    },
    adult: {
      caption: 'default',                     // not fixed by the rules; a project may give one
      look: 'soft neutrals',
      decals: { set: ['default', 'blink', 'scared', 'deadpan'], locked: false },
      voice: { oneVoice: true, oneSpeed: true, fx: [] },
    },
    narrator: {                               // the voice-over (normally the hero's own voice)
      caption: 'default',
      voiceOver: true,                        // A4: never speaks on camera, no lip-sync; speaks to the viewer only in the CTA
      onScreenShare: 0.33,                    // A4: the hero appears in about a third of their beats, always reacting
      verdictsPerEpisode: [2, 3],             // A4: flat-verdict lines
      maxEllipses: 3,                         // A4: at most 3 "..." pauses, only before reveals
      sameStartGap: 3,                        // A4: never two lines within about 3 s starting with the same word
      voice: { oneVoice: true, oneSpeed: true, fx: [] },
    },
  },
  cast: { maxHumanRoles: 3, maxPerShot: 2 },  // A5

  captions: {
    colours: { friend: '#3DFF6E', threat: '#B58CFF' }, // F3 (danger red is core's)
    styles: {
      friend: { colour: 'friend' },
      threat: { colour: 'threat', italic: true, jitterPx: [2, 3], jitterEveryFrames: 2, dangerWord: 'danger' },
      threatWhisper: { colour: 'danger', italic: true, scale: 0.9, jitterPx: [0, 0] },
    },
  },

  // A3: the first 3 seconds; S: the hook build-fail
  hook: {
    maxSeconds: 1.5, maxWords: 8, words: [4, 8],
    narratorStartMax: 0.1,                    // the narrator starts within 0.1 s of frame 1
    endBeforeCut: 0.05,                       // the hook's last word ends at least 0.05 s before the cut
    signatureUnderPeakDb: 17, signatureDuckDb: 6, // the signature sound under the hook line, no sub-bass
    cleanSeconds: 1.5,                        // only captions and one small corner element
    swipeWindow: [3, 6],                      // put a new question here, never exposition
  },

  // A2: the beat map (percent of runtime). The direction drops A2's word counts and keeps the order as a guide.
  // `label:` in video.yaml names a slot; several beats may share 'escalation' or 'cliffhanger'.
  beatMap: [
    { slot: 'hook', from: 0, to: 0.025, job: 'A literal, logical claim about what the threat is doing that raises an instant question.' },
    { slot: 'hook2', from: 0.025, to: 0.055, job: 'A plain new fact that makes the hook impossible or worse. Never a restatement.' },
    { slot: 'setup', from: 0.055, to: 0.17, job: 'One backstory line that opens the long mystery, then "Rule [RULE#]." and the rule itself.' },
    { slot: 'friend', from: 0.17, to: 0.25, job: 'Introduce [FRIEND] and the dumb plan that will break the rule. The first joke.' },
    { slot: 'test', from: 0.25, to: 0.34, soundOnly: 2.0, job: "Sound-only: the threat's signature sound. The rule breaks in the next beat; the stamp lands on the verdict word." },
    { slot: 'escalation', from: 0.34, to: 0.62, steps: 3, job: 'Three steps, each more personal and physical. A joke between every two scares.' },
    { slot: 'turn', from: 0.62, to: 0.72, soundOnly: 1.2, job: "The threat's pattern breaks (it stops early, a light dies, silence falls). Then the last laugh." },
    { slot: 'cliffhanger', from: 0.72, to: 0.92, soundOnly: [1.5, 2.0], job: 'The plant pays off, the consequence, someone in danger, the freeze.' },
    { slot: 'reveal', at: 0.83, job: 'The key reveal word; every sound cuts dead on it (mark: reveal).' },
    { slot: 'peak', at: 0.85, job: 'After 1.0-1.2 s of total silence, the scare peak: the loudest sound in the video (mark: peak).' },
    { slot: 'freeze', at: 0.92, stinger: 0.5, job: 'Freeze on the 0.5 s stinger beat.' },
    { slot: 'cta', seconds: [4.0, 4.5], job: 'The CTA over the last 4.0-4.5 s.' },
  ],

  // A6 + direction 3: the threat as numbers
  threat: {
    movesOnScreen: false,                     // it moves only in the dark, between shots (never seen moving while lit)
    touches: false,                           // never touches anyone; never a grab
    minGapPx: 20,                             // Parts 3-4: every near-miss keeps at least 20 px at phone size
    staticTolPx: 2,                           // engine: tracking jitter allowed on a still threat (a blink is the one exception)
    reveal: ['parts', 'backlit silhouette', 'head in shadow'], // across the season
    finaleHeadFrames: [1, 2],                 // at most 1-2 frames of its head in shadow, in the finale
    rulesCount: [5, 8],                       // A0/A6: 5-8 numbered rules
    identityLockWords: [35, 80],              // B4: the threat's lock
    tell: { corePx: [24, 36], bloomPx: [80, 100], flare: 0.45, flareDecay: 0.06, blinkDip: [0.25, 0, 0.3] }, // C4 (values for a glint)
    tellPlant: { px: [6, 10], frames: 10 },   // A8: subliminal [TELL] plant, only after the threat is in
  },

  // A7: comedy (the direction: jokes are pressure valves, not the plot)
  comedy: {
    scareToLaugh: [60, 40],
    quietStart: 10,                           // no jokes in the first 10 s or so
    window: [0.17, 0.72],                     // comic beats every 2-5 s inside this share of the runtime
    every: [2, 5],
    lastLaughAt: [0.69, 0.72],                // from the friend; no jokes after it
    reaction: 0.5,                            // friend gags: comic sound just after the punch word, 1-2 word caption, about 0.5 s reaction
    gagCaptionWords: [1, 2],
    punchShare: 0.5, punchScale: [1.2, 1.25], // about half get a snap punch-in; never the last laugh
    goofyMusicSeconds: 5,                     // goofy music only under the friend's intro
  },

  // A8: plants and payoffs
  plants: { ruleListHold: 4.0, circleDraw: 0.4, pulseHz: 2.5, commentBait: [4, 5], quotableLines: [3, 4] },

  // A10: cliffhanger types (a different one each episode) and the CTA
  cliffhangerTypes: ['hand on the forbidden thing', "a voice where it shouldn't be", "don't turn around", 'someone missing',
    'everyone going quiet but one', 'a sound nobody made', 'a message'],
  endCard: {
    text: ['[GOAL] LIKES', '= PART [N+1]'],   // F6 layout; [GOAL] in yellow, the rest white; the number matches the spoken goal
    goalColour: 'key',
    ctaLine: 'Hit [GOAL IN WORDS] likes for part [N+1 in words]. Before [the danger in 3-7 words, ending on a concrete noun].',
    ctaWords: [10, 13], ctaSeconds: [4.0, 4.5], dangerWords: [3, 7],
    smallerGoals: ['500', '250'],             // keep CTA versions ready that fit the same beat
  },

  // C5: the freeze and the end card (the export stage reads post.freeze)
  post: {
    grade: 'night',                           // B1/B6: the blue-black night
    freeze: {
      at: 0.92, seconds: 4.5,                 // freeze the last frame for the final 4.5 s
      flashFrames: 3, flash: { rgb: [200, 0, 0], alpha: 0.6 },
      tint: 0.18, tintRgb: [110, 0, 0], vignette: 0.55,
      punch: 1.2, punchFrames: 8,             // 100% -> 120%, eased out, centred on the action
      ring: { r: 46, stroke: 6 },             // red circle round the [TELL], tracking the punch-in
      pitchDeg: 1.7, keepAboveY: 700,         // the final shot's camera static, pitched so the action sits above the card
      cardBounce: 0.32, ctaDelay: 0.5,        // the end card pops on the stinger frame; the CTA voice about 0.5 s later
      belowCard: { darken: 0.4, blurPx: 3, rampFrames: 4, offsetPx: 20, featherPx: 60 },
      hide: ['captions', 'label', 'tally'],   // the CTA captions go under the card
    },
  },

  // B1/B6 mood: the night rigs (three.js physical units). engine/lights' night.* rigs read these.
  lightMoods: {
    default: 'night.practical',
    night: {
      background: '#03050b',
      fog: { color: '#04070f', density: [0.008, 0.02], default: 0.012, off: ['insert', 'xcu', 'overhead'] },
      hemi: { sky: ['#1d2d52', '#2a3d66'], ground: ['#0a0705', '#140b06'], intensity: [0.16, 0.35], wideRoom: [0.55, 0.62] },
      env: { room: '#060a14', warmStrip: { color: '#ff8a2a', gain: 5, scale: [0, 1.6] }, coldWindow: { color: '#7090d0', gain: [1.3, 1.4] },
        intensity: [0.14, 0.25], practicalOff: 0.12 },
      practical: { emissive: { color: '#ff9a3c', intensity: [6, 9] },
        spot: { color: '#ff8a2a', intensity: 45, angle: Math.PI / 2.4, penumbra: 0.95, decay: 2 },
        rims: { color: ['#ff9a50', '#ffa060'], intensity: [6, 40] } },
      phone: { screen: { color: ['#5a8cff', '#bcd6ff'], intensity: [0.6, 2.2] }, rectArea: { color: '#9fc4ff', intensity: [3, 6] },
        point: { intensity: [0.6, 3] }, faceKey: { color: ['#9fc4ff', '#bcd0ff'], intensity: [14, 34] } },
      flashlight: { color: '#f4f7ff', intensity: [16, 70], angle: [0.3, 0.5], penumbra: [0.55, 0.9], decay: [1.4, 1.5], shadowMapSize: 2048 },
      moon: { color: '#a9c6ff', intensity: [110, 300], typical: [220, 260], blinds: { slats: [8, 9], open: [0.45, 0.55] } },
      fill: { color: '#5a6c9e', intensity: [0.7, 3.5] },   // never a pure-black void
      rim: { color: '#8aa8e8', intensity: [10, 22] },      // on the hero's hair and shoulders
    },
  },

  // E1: music moods (RMS before the master). `bed` is the music registry mood that plays it.
  music: {
    moods: {
      dread: { bed: 'dread', level: -30, pulseEvery: 0.75 },               // a low dark-ambient drone, optional soft pulse
      goofy: { bed: 'goofy', level: -27, only: 'friend intro', stop: 'dead' },
      panic: { bed: 'hype', riserHz: [600, 7000], dropPeak: -10 },         // string stab + noise riser into the cut, bass drop on it
      creeping: { bed: 'suspense', level: [-47, -33] },                    // a faint high whine or thin rising sine
      climax: { bed: 'suspense', stop: 'freeze' },                         // a high violin tremolo under the last line
      cta: { bed: 'dread', level: -33.5, cut: 'last frame' },              // a low drone
    },
    hardCutOn: ['hit', 'scratch', 'tick', 'freeze'], // dead stops (through core's 8 ms fade); everything else crossfades 1.0 s
    dropInSoundOnly: true,                    // no music in sound-only tension beats: room tone and one steady ambience
  },
  scare: {
    silence: [1.0, 1.2],                      // A2/E1: total silence before the peak (fx and music exactly zero)
    peakAt: 0.85, revealAt: 0.83,
    peakDbfs: -2,                             // E2: before the master, dry and close, loudest on full range and on a phone
    subRing: 1.0,                             // a sub drop ringing about 1 s
    stinger: { screechPeak: -11.5, boomPeak: -8, boomHz: [72, 30], drive: 1.3, lowpassHz: 160, ring: 1.0, boomDuckFrom: 0.25 }, // E1/E2: quieter than the peak
  },

  // E2: the horror sound palette (SFX library ids from engine/CONTRACTS.md)
  sfxPalette: {
    signature: { files: [2, 3], peakAfterMaster: -3, roomSendDb: -11 }, // the threat's signature: made once as 2-3 fixed files, reused
    horror: ['door.knock', 'door.creak', 'door.slam', 'door.latch', 'heartbeat', 'sting.horror', 'riser', 'whoosh.long', 'hit.heavy', 'hit.thud', 'hit.slam'],
    comedy: ['slide.whistle', 'record.scratch', 'ui.buzz', 'bwomp', 'womp', 'ui.ding', 'hit.light'],
    ambience: ['room.tone', 'hvac', 'fridge.hum', 'rain'],
    heartbeat: { bpm: [[70, 74], [76, 86], [128, 136]], ctaBpm: 60, peakDb: [-23, -12], levelJitterDb: 0.5, gapJitter: 0.05 }, // continuous across cuts
  },

  // F6 overlays this format uses, and their text
  overlays: {
    use: ['label', 'tally', 'stamp', 'readout', 'counter', 'progress', 'corner_pop', 'name_tag', 'sfx_caption', 'list', 'tracked_text', 'reveal', 'end_card'],
    text: {
      label: '[SERIES] – PART [N]',           // fades in at the first cut after the hook
      tally: 'RULES BROKEN: [count]',         // carries across episodes (projects/<p>/carry.yaml)
      stamp: 'RULE [RULE#]: BROKEN',          // slams on the verdict word, then flies into the tally
      cornerPops: ['[ONE-WORD WARNING].', '[NAME] NO.'],
      nameTag: '[NAME] – [DEADPAN STAT]: 0',
      ruleStrip: 'list with style handwritten', // the rule list / one rule strip: handwriting font on blank paper, red marker circle
    },
  },

  // I: the hook style
  thumb: { hook: { line1Colour: 'danger', line2Colour: 'default', line1Scale: 1.18 } },

  // J: upload text
  upload: {
    genreLine: 'A horror-comedy for teens and up.',
    storyLines: 'two lines: the rule, and who broke it',
    titlePatterns: ['Never [Do X] If [Threat Does Y] (Part [N])', 'My [Friend] [Did The Forbidden Thing] (Part [N])'],
    genreTags: ['#horrorstory', '#scarystory', '#animation'],
  },

  // BUILD-FAIL RULES (Part S + the formula), run by the qa stage after the core checks. Core's list comes first.
  // A param whose value is a string starting with 'cfg.' is a path into the merged config, read at check time,
  // so project/video overrides apply. Lines are matched to roles through the video's cast. Checks and params:
  //   runtime_range        { range }                      final duration inside [min, max] s
  //   narrator_wps         { range, maxBeat, roles, except } every spoken beat of these roles inside range w/s, none over maxBeat; beats whose label is in except are skipped
  //   beat_count           { range }                      number of beats
  //   beat_seconds         { range, except }              every beat with lines lasts range s (labels in except skipped)
  //   hook_seconds         { label, maxSeconds, maxWords } the hook beat's line(s)
  //   narration_no_digits  { roles }                      no digits in these roles' line text (numbers as words; captions show digits)
  //   has_cta              { label, words }               the last beat has this label, names the like goal and the next part, word count in range
  //   has_end_card         { minHold }                    an end_card overlay up for at least minHold s, to the end
  //   has_freeze           { minSeconds }                 a freeze fx, held at least minSeconds
  //   freeze_last          {}                             the freeze runs to the last frame; nothing after the CTA's last frame
  //   shot_count           { main, maxInserts }           camera setups inside main; inserts (preset insert) at most maxInserts
  //   locked_decals        { roles }                      these roles never change decal and never blink (a role with decals.count 0 shows none)
  //   min_screen_gap       { role, others, px }           tracks.json: the role's boxes stay at least px from every other role's boxes
  //   threat_static        { role, tolPx }                tracks.json: the role's body box moves at most tolPx between frames inside a shot
  //   silence_before_peak  { mark, seconds }              fx and music exactly 0, mix below cfg.qa.silence.mixBelowDb, for seconds[0]+ before the mark
  //   peak_loudest         { mark }                       the cue at the mark has the highest peak and loudness of the video (the stinger included)
  //   no_whisper           {}                             no line uses a whisper fx
  //   label_present        { type }                       a label overlay from the first cut after the hook, off on the freeze
  //   tally_carries        { key }                        the tally starts at carry.yaml's count and ends at it or one more
  // core's (engine/core.config.ts): captions_spell_script, caption_colours_max, music_under_voice, one_voice_per_character
  buildFail: [
    ...core.buildFail,
    { id: 'runtime', check: 'runtime_range', params: { range: 'cfg.length.seconds' }, message: 'Direction 2: the runtime is up to about 75 s, never padded.' },
    { id: 'narrator-pace', check: 'narrator_wps', params: { range: 'cfg.pace.narratorWps', maxBeat: 'cfg.pace.maxWps', roles: ['hero', 'narrator'], except: ['cta'] }, message: 'Direction 2: the narrator runs about 2.5-2.9 words per second, no beat over 3.0.' },
    { id: 'beat-count', check: 'beat_count', params: { range: 'cfg.pace.beats' }, message: 'Direction 2: about 14-20 beats.' },
    { id: 'beat-length', check: 'beat_seconds', params: { range: 'cfg.pace.beatSeconds', except: ['hook', 'hook2', 'cta', 'freeze'] }, message: 'Direction 2: spoken beats about 3-6 s (the hook pair is held to A3, the CTA to A10).' },
    { id: 'hook', check: 'hook_seconds', params: { label: 'hook', maxSeconds: 'cfg.hook.maxSeconds', maxWords: 'cfg.hook.maxWords' }, message: 'S: the hook is at most 1.5 s and 8 words.' },
    { id: 'no-digits', check: 'narration_no_digits', params: { roles: ['hero', 'narrator'] }, message: 'S/D2: the narration has no digits (numbers as words; the captions show digits).' },
    { id: 'cta', check: 'has_cta', params: { label: 'cta', words: 'cfg.endCard.ctaWords' }, message: 'S/A10: the last beat names the like goal and the next part.' },
    { id: 'end-card', check: 'has_end_card', params: { minHold: 'cfg.overlays.endCard.minHold' }, message: 'A10/F6: "[GOAL] LIKES = PART [N+1]" stays up at least 4.5 s.' },
    { id: 'freeze', check: 'has_freeze', params: { minSeconds: 'cfg.post.freeze.seconds' }, message: 'S/C5: the freeze is at least 4.5 s.' },
    { id: 'freeze-last', check: 'freeze_last', params: {}, message: 'C5: nothing after the CTA; the last frame loops into frame 1.' },
    { id: 'shots', check: 'shot_count', params: { main: 'cfg.cuts.mainShots', maxInserts: 'cfg.cuts.maxInserts' }, message: 'S: 12-20 main shots and at most 2 inserts.' },
    { id: 'locked-decals', check: 'locked_decals', params: { roles: ['friend', 'threat'] }, message: "B4/H2: the friend's face never changes or blinks; the threat has no decal." },
    { id: 'threat-gap', check: 'min_screen_gap', params: { role: 'threat', others: ['hero', 'friend', 'adult'], px: 'cfg.threat.minGapPx' }, message: 'A6: the threat never touches anyone.' },
    { id: 'threat-static', check: 'threat_static', params: { role: 'threat', tolPx: 'cfg.threat.staticTolPx' }, message: 'A6: the threat never moves on screen; it moves only in the dark, between shots.' },
    { id: 'silence', check: 'silence_before_peak', params: { mark: 'peak', seconds: 'cfg.scare.silence' }, message: 'A2/E1: 1.0-1.2 s of total silence before the scare peak.' },
    { id: 'peak', check: 'peak_loudest', params: { mark: 'peak' }, message: 'A2/E2: the scare peak is the loudest sound in the video, the stinger quieter.' },
    { id: 'no-whisper', check: 'no_whisper', params: {}, message: 'Direction 4: no whispering.' },
    { id: 'label', check: 'label_present', params: { type: 'label' }, message: 'F6: the top label "[SERIES] – PART [N]" from the first cut after the hook.' },
    { id: 'tally', check: 'tally_carries', params: { key: 'tally' }, message: 'A5/F6: the rules-broken tally carries across episodes.' },
  ],
};

export default format;
