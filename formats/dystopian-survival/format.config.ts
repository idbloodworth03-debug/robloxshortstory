// DYSTOPIAN-SURVIVAL FORMAT PACK: the numbers of formats/dystopian-survival/rules.md, merged over engine/core.config.ts.
//   cfg = deepMerge(core, this, project.yaml overrides, video.yaml overrides)  (engine/lib/project.ts)
// Objects merge key by key; arrays and values replace. Rule references (A2, C5, E1, ...) point into rules.md;
// "direction" is THE CREATOR'S DIRECTION at the top of rules.md, which overrides every rule that conflicts.
// Many blocks here (beatMap, comedy, plants, threat.broadcastWords, ...) are read by people writing a part, not by
// the engine; the qa stage reads the ones named in buildFail through their 'cfg.' paths.
import core from '../../engine/core.config.ts';

const format = {
  name: 'dystopian-survival',
  description: 'Vertical dystopian survival shorts: a survivor narrates a flat field log, a companion copes with dry jokes, a faceless patrol with one cold lamp is shown in parts, hazy ash-dusk ruins, a supply counted on screen, one dead silence before the biggest hit, and a freeze on the danger with a like-goal card.',

  // direction 5 / A1: length and pace
  length: {
    kind: 'short',
    seconds: [0, 75],                         // up to about 75 s, never padded (no minimum); an approved exception goes in the video's overrides
  },
  pace: {
    narratorWps: [2.9, 3.6],                  // the narrator runs about 2.9-3.6 words per second (fitted to the creator's narrator voice) ...
    maxWps: 4.8,                              // ... no beat over 4.8 (catches only crammed lines)
    beats: [14, 20],                          // about 14-20 beats
    beatSeconds: [3, 6],                      // spoken beats about 3-6 s, one new fact or event per beat
    ctaExempt: true,
    wordShare: { narrator: 0.75, companion: 0.13, hunter: 0.07, otherMax: 0.05 }, // A1, a guide
  },
  cuts: {
    count: null,                              // no fixed cut count; the picture changes at least every 4 s (core C2)
    mainShots: [12, 20],                      // S build-fail: main shots (camera setups)
    maxInserts: 2,                            // S build-fail
    mainShotSeconds: [1.5, 6],                // A1
    insertSeconds: [0.4, 1.0],                // A1
  },
  timing: {                                   // A1: real pauses between sentences (0.4 s), as the first series
    beatLead: 0.3,
    lineGap: 0.4,
    sentenceGap: 0.4,
    beatTail: 0.5,
  },

  // direction 5 / D: voices stay the same the whole time
  voices: {
    fitSpeed: false,                          // one speed per character, never fitted per line
    pitchSemitones: [0, 0],                   // no pitch shifts
    whisper: { allowed: false },              // no whispering
    allowedFx: ['wall', 'phone', 'device'],   // only where a voice comes from: through a wall, a phone, a radio or speaker
  },

  // A5 (cast), B3/B4 (look and decals), F3 (caption colours), D (voices)
  roles: {
    hero: {
      caption: 'default',                     // white, one yellow key chunk per sentence (F3, core)
      look: 'muted field colours with one rust or amber accent', // B3
      decals: { set: ['default', 'blink', 'deadpan', 'scared', 'sad', 'shocked'], locked: false }, // B4: drawn in advance; changes only on a cut
      props: ['backpack', 'goggles', 'notebook', 'flashlight'], // A5: the gear, and the light source of the night scenes
      narrates: true,                         // A4: the survivor is the first-person narrator (voice-over, no lip-sync)
      voice: { oneVoice: true, oneSpeed: true, fx: [] },
    },
    companion: {
      caption: 'companion',                   // F3: the whole chunk green, for the whole series
      look: 'one loud warm element that never changes', // B3
      decals: { count: 1, locked: true, blink: false }, // B4: exactly one decal, never swapped, never blinking
      lines: { perEpisode: [3, 4], words: [4, 7], maxCatchphrases: 1 }, // A5
      voice: { oneVoice: true, oneSpeed: true, fx: [], allowedFx: ['device'] }, // the radio filter only when heard over a radio
    },
    hunter: {
      caption: 'hunter',                      // F3: purple italic, no jitter, red on a danger word
      look: 'slate and charcoal only, plus the cold lamp', // B3; matte armour, a black glossy visor
      decals: { count: 0, locked: true },     // B4: no face, ever (the visor)
      lines: { words: [3, 6], fixedPhrases: true }, // A6/D: only the bible's few fixed broadcast phrases
      voice: { oneVoice: true, oneSpeed: true, speed: [0.9, 1.0], fx: ['device'] }, // D: slower than the others, always the device filter
    },
    other: {
      caption: 'default',                     // traders, strangers, family over a radio
      look: 'muted, through the lock',
      decals: { set: ['default', 'blink', 'scared', 'deadpan'], locked: false },
      voice: { oneVoice: true, oneSpeed: true, fx: [] },
    },
    narrator: {                               // the voice-over (normally the hero's own voice)
      caption: 'default',
      voiceOver: true,                        // A4: never speaks on camera, no lip-sync; speaks to the viewer only in the CTA
      onScreenShare: 0.33,                    // A4: the hero appears in about a third of their beats, always doing something practical
      verdictsPerEpisode: [2, 3],             // A4: flat-verdict lines
      maxEllipses: 3,                         // A4: at most 3 "..." pauses, only before reveals
      sameStartGap: 3,                        // A4: never two lines within about 3 s starting with the same word
      voice: { oneVoice: true, oneSpeed: true, fx: [] },
    },
  },
  cast: { maxHumanRoles: 3, maxPerShot: 3 },  // A5: at most 3 speaking roles; at most 3 figures sharp in one shot

  captions: {
    colours: { companion: '#3DFF6E', hunter: '#B58CFF' }, // F3 (danger red and key yellow are core's)
    styles: {
      companion: { colour: 'companion' },
      hunter: { colour: 'hunter', italic: true, jitterPx: [0, 0], dangerWord: 'danger' }, // calm: no jitter
    },
  },

  // A3: the first 3 seconds; S: the hook build-fail
  hook: {
    maxSeconds: 2.5, maxWords: 6, words: [4, 6], // the most that fits in 2.5 s at 2.5-2.9 w/s
    needsNumber: true,                        // a number in it, as a word; the day shows on the readout from frame 1, spoken later
    narratorStartMax: 0.1,                    // the narrator starts within 0.1 s of frame 1
    endBeforeCut: 0.05,                       // the hook's last word ends at least 0.05 s before the cut
    bedUnderPeakDb: 17,                       // the wasteland bed (wind + a low drone) at least 17 dB under the voice, no sub-bass
    cleanSeconds: 1.5,                        // only captions and one small corner element
    swipeWindow: [3, 6],                      // put a new question here, never exposition
  },

  // A2: the beat map (share of the runtime). `label:` in video.yaml names a slot; several beats may share
  // 'escalation' or 'cliffhanger'.
  beatMap: [
    { slot: 'hook', from: 0, to: 0.035, job: 'A stark, literal survival fact with a number and stakes. At most 2.5 s and 6 words; the day is on the readout.' },
    { slot: 'hook2', from: 0.035, to: 0.065, job: 'A plain new fact that makes it worse. Never a restatement. The day may be spoken here.' },
    { slot: 'setup', from: 0.065, to: 0.17, job: 'Where and when (the readout), the objective, and the rule that will matter (the notebook).' },
    { slot: 'companion', from: 0.17, to: 0.25, job: 'The companion and the plan. The first dry joke.' },
    { slot: 'approach', from: 0.25, to: 0.34, soundOnly: [1.5, 2.0], job: "Moving out. 1.5-2 s sound only: the patrol's signature (a far siren or a scanner chirp)." },
    { slot: 'escalation', from: 0.34, to: 0.62, steps: 3, job: 'Three obstacles, each costlier. The cost lands on the counter or the notebook. The second dry joke may land in the first half.' },
    { slot: 'turn', from: 0.62, to: 0.72, soundOnly: 1.2, job: 'The plan breaks: the light changes, the siren stops, the patrol turns the wrong way, the supply runs out. No jokes from here on.' },
    { slot: 'cliffhanger', from: 0.72, to: 0.92, soundOnly: [0.8, 1.2], job: 'The rule pays off, the consequence, someone in danger, the dead silence and the peak.' },
    { slot: 'reveal', at: 0.83, job: 'The key reveal word; every sound cuts dead on it (mark: reveal).' },
    { slot: 'peak', at: 0.85, job: 'After 0.8-1.2 s of total silence, the biggest hit: the loudest sound in the video (mark: peak).' },
    { slot: 'freeze', at: 0.92, stinger: 0.5, job: 'Freeze on the 0.5 s stinger beat; the end card pops.' },
    { slot: 'cta', seconds: [4.0, 4.5], job: 'The CTA over the last 4.0-4.5 s.' },
  ],

  // A6: the patrol as numbers
  threat: {
    movesOnScreen: 'slowly',                  // walks, stops, turns its head, scans; never fast
    runsPerSeries: 1,                         // it runs on screen at most once per series, in the finale
    touches: false,                           // never a hit, a grab or a touch on screen
    minGapPx: 20,                             // every near miss keeps at least 20 px at phone size
    staticTolPx: 2,                           // while it is meant to be still (listening, scanning), within 2 px
    broadcastWords: [3, 6],                   // D: the bible's fixed phrases, 3-6 words each
    reveal: { 'parts 1-2': ['the lamp in the haze', 'boots', 'a shadow on a wall', 'the full figure far away and small'],
      'parts 3-5': ['the full figure at a middle distance', 'two together', 'the scanner sweep'],
      'parts 6-8': ['a close shot of the visor (an empty reflection)', 'something about who is inside'],
      never: ['a face', 'a weapon pointed at anyone', 'a hit, grab or touch', 'blood', 'a capture on screen'] },
    tell: { what: 'one small round pale-cyan brow lamp', coldestLight: true, sweeps: false }, // C: always the coldest light in the frame
    tellPlant: { px: [6, 10], frames: 10 },   // A8: the lamp in the haze before the patrol is introduced
  },

  // A7: tone and humour (tension first)
  comedy: {
    tensionToHumour: [85, 15],
    jokes: [1, 2],                            // one or two dry jokes per part, never more
    firstIn: 'companion',                     // the first lands in the companion beat (17-25%)
    secondIn: 'escalation first half',        // the second, if any
    lastLaughAt: 0.62,                        // no jokes after the turn
    maxComicSfx: 1,                           // at most one soft comic sound per part ('womp' or 'pop'), just after the punch word
    comicSfx: ['womp', 'pop'],
    goofyMusic: false,                        // never
    never: ['hunger', 'losing someone', 'the patrol taking someone', 'real-world disasters or groups'],
  },

  // A8: plants and payoffs
  plants: { notebookHold: 4.0, circleDraw: 0.4, counterOnWord: true, commentBait: [4, 5], quotableLines: [3, 4] },

  // A10: cliffhanger types (a different one each part, rotating) and the CTA
  cliffhangerTypes: ['a light finds them', 'a broadcast says their name', 'the supply hits zero', 'a door or hatch closes behind them',
    'the companion is gone', 'footsteps stop right behind', 'the map is wrong', 'someone they trusted is wearing the visor'],
  endCard: {
    text: ['[GOAL] LIKES', '= PART [N+1]'],   // the core end card; [GOAL] in yellow, the rest white
    goalColour: 'key',
    ctaLine: 'Hit [GOAL IN WORDS] likes for part [N+1 in words]. Before [the danger in 3-7 words, ending on a concrete noun].',
    ctaWords: [10, 14], ctaSeconds: [4.0, 4.5], dangerWords: [3, 7],
    smallerGoals: ['500', '250'],
    finale: 'Like and subscribe',             // the finale may resolve the series with a plain CTA instead
  },

  // B: the ash-dusk grade; C5: the freeze (core numbers, as the first series)
  post: {
    grade: 'ash',                             // cool shadows, warm highlights, saturation 0.8; night scenes use 'night'
    freeze: {
      at: 0.92, seconds: 4.5,                 // freeze the last frame for the final 4.5 s
      flashFrames: 3, flash: { rgb: [200, 0, 0], alpha: 0.6 },
      tint: 0.18, tintRgb: [110, 0, 0], vignette: 0.55,
      punch: 1.2, punchFrames: 8,             // 100% -> 120%, eased out, centred on the danger
      ring: { r: 46, stroke: 6 },             // red circle round the [TELL] lamp, tracking the punch-in
      pitchDeg: 1.7, keepAboveY: 700,         // the final shot's camera static, the action above the card
      cardBounce: 0.32, ctaDelay: 0.5,
      belowCard: { darken: 0.4, blurPx: 3, rampFrames: 4, offsetPx: 20, featherPx: 60 },
      hide: ['captions', 'label', 'counter', 'readout', 'progress'], // the CTA captions go under the card
    },
  },

  // B: light moods (engine/lights rigs; the dusk.ash rig keeps its own numbers in engine/lights/rigs.js DEFAULTS)
  lightMoods: {
    default: 'dusk.ash',                      // day exterior: a low amber sun ~60 deg off the lens, grey-teal sky fill, warm rim, haze fog
    day: { rig: 'dusk.ash', params: { side: 1, haze: 1, fill: 1 } },
    night: { rig: 'night.moon', practicals: ['fire', 'tower'] }, // the ruins kit's fire barrel and the far wall's tower lamps
    shelter: { rig: ['night.practical', 'night.flashlight'] },
    turn: 'a light dies (`until:` on the rig)',
    neverBlack: true,                         // core B6
  },

  // E1: music moods (RMS before the master). `bed` is the music registry mood that plays it.
  music: {
    moods: {
      wasteland: { bed: 'dread', level: -31 },                          // the default bed under narration: a low drone
      stalk: { bed: 'suspense', level: [-44, -36], stop: 'reveal' },    // the patrol is near; cuts dead on the reveal
      run: { bed: 'hype', level: -28, maxPerPart: 1, stop: 'dead' },    // a dash across open ground, once a part at most
      loss: { bed: 'sad', level: -32, maxSeconds: 4 },                  // after a cost; never under a joke
      camp: { bed: 'chill', level: -30, notAfter: 0.62 },               // a rare safe moment, never in the last 30% before the cliffhanger
      cta: { bed: 'dread', level: -33.5, cut: 'last frame' },
    },
    hardCutOn: ['reveal', 'peak', 'freeze', 'light dies', 'siren stops'], // core's 8 ms; everything else crossfades 1.0 s
    dropInSoundOnly: true,                    // no music in sound-only beats: wind, ambience and the signature only
  },
  scare: {
    silence: [0.8, 1.2],                      // A2/E1: total silence before the peak (fx and music exactly zero)
    peakAt: 0.85, revealAt: 0.83,
    peakDbfs: -2,                             // E1: dry and close, the loudest sound in the video
    stinger: { quieterThanPeak: true },       // the freeze stinger stays under the peak
  },

  // E2: the survival sound palette (SFX library ids from engine/CONTRACTS.md)
  sfxPalette: {
    patrol: ['scanner.chirp', 'siren.far', 'step.concrete', 'hit.slam'],
    survival: ['radio.static', 'step.concrete', 'step.grass', 'whoosh.short', 'swish', 'door.creak', 'door.slam', 'door.latch', 'lights.on',
      'hit.thud', 'hit.heavy', 'riser', 'heartbeat'],
    ambience: ['wind.ash', 'room.tone', 'rain', 'crowd.murmur'],
    humour: ['womp', 'pop'],
    stingers: ['sting.horror', 'sting.sad', 'sting.hype'],
    heartbeatFrom: 0.7,                       // heartbeat only in the last 30%
    toBuild: [],                              // all built (Curfew Line Part 1 added wind.ash, scanner.chirp, siren.far to engine/audio/sfx.py)
  },

  // F6: overlays this format uses, and their text
  overlays: {
    use: ['label', 'readout', 'counter', 'progress', 'list', 'stamp', 'corner_pop', 'name_tag', 'sfx_caption', 'reveal', 'end_card'],
    text: {
      label: '[SERIES] – PART [N]',           // from the first cut after the hook to the freeze
      readout: 'DAY [N] · [TIME]',            // top left, frame 1 to the freeze (the hook's one corner element); the day carries
      counter: '[SUPPLY]: [N]',               // top centre; changes only on screen; starts at carry.yaml's supply count
      progress: 'dots for the stops left',    // at most twice a part
      list: 'the notebook, style handwritten', // one rule held at least 4 s, red circle from the spoken number
      stamps: ['[ITEM]: LOST', 'RULE [N]: BROKEN', '[PLACE]: REACHED'], // on the verdict word; at most 2 a part
      cornerPops: ['[ONE-WORD WARNING].', '[NAME], NO.'], // at most 1 a part
      nameTag: '[NAME] – [DRY STAT]',         // once per character per series
      sfxCaptions: ['CHIRP.', 'SIREN.', 'CLUNK.'], // sound-only beats and the peak only
    },
    limits: { stamp: 2, corner_pop: 1, reveal: 1, progress: 2 },
  },

  // I: the hook style (the video's thumb.hookColours sets the colours; the engine fits each line to the width)
  thumb: { hook: { line1Colour: 'default', line2Colour: 'danger', colours: ['white', 'red'] } },

  // J: upload text
  upload: {
    genreLine: 'A survival story for teens and up.',
    storyLines: 'two lines: the objective and its deadline; the rule and what it cost',
    titlePatterns: ['We Have [Supply] For One More Day (Part [N])', 'Never [Do X] After [Time] (Part [N])',
      '[Number] Rules For Surviving [Place] (Part [N])'],
    genreTags: ['#survival', '#dystopia', '#storytime', '#animation'],
  },

  // BUILD-FAIL RULES (Part S), run by the qa stage after the core checks. Core's list comes first. A param whose
  // value starts with 'cfg.' is read from the merged config at check time. See formats/horror-comedy/format.config.ts
  // for what each check does and its params. Two params are this format's:
  //   locked_decals { faceless }  roles that may show no decal at all (default ['threat'])
  //   tally_carries { type }      the overlay type to read (default 'tally'); here the supply counter
//   threat_static { exceptDo }  skip shots where the role has one of these actions (default none)
  buildFail: [
    ...core.buildFail,
    { id: 'runtime', check: 'runtime_range', params: { range: 'cfg.length.seconds' }, message: 'Direction 5: the runtime is up to about 75 s, never padded.' },
    { id: 'narrator-pace', check: 'narrator_wps', params: { range: 'cfg.pace.narratorWps', maxBeat: 'cfg.pace.maxWps', roles: ['hero', 'narrator'], except: ['cta'] }, message: 'Direction 5: the narrator runs about 2.9-3.6 words per second, no beat over 4.8 (fitted to am_adam at 1.09).' },
    { id: 'beat-count', check: 'beat_count', params: { range: 'cfg.pace.beats' }, message: 'Direction 5: about 14-20 beats.' },
    { id: 'beat-length', check: 'beat_seconds', params: { range: 'cfg.pace.beatSeconds', except: ['hook', 'hook2', 'cta', 'freeze'] }, message: 'Direction 5: spoken beats about 3-6 s (the hook pair is held to A3, the CTA to A10).' },
    { id: 'hook', check: 'hook_seconds', params: { label: 'hook', maxSeconds: 'cfg.hook.maxSeconds', maxWords: 'cfg.hook.maxWords' }, message: 'S/A3: the hook is at most 2.5 s and 6 words.' },
    { id: 'no-digits', check: 'narration_no_digits', params: { roles: ['hero', 'narrator'] }, message: 'S/A4: the narration has no digits (numbers as words; the captions show digits).' },
    { id: 'cta', check: 'has_cta', params: { label: 'cta', words: 'cfg.endCard.ctaWords' }, message: 'S/A10: the last beat names the like goal and the next part.' },
    { id: 'end-card', check: 'has_end_card', params: { minHold: 'cfg.overlays.endCard.minHold' }, message: 'A10: "[GOAL] LIKES = PART [N+1]" stays up at least 4.5 s.' },
    { id: 'freeze', check: 'has_freeze', params: { minSeconds: 'cfg.post.freeze.seconds' }, message: 'S/C5: the freeze is at least 4.5 s.' },
    { id: 'freeze-last', check: 'freeze_last', params: {}, message: 'S/C5: nothing follows the freeze.' },
    { id: 'shots', check: 'shot_count', params: { main: 'cfg.cuts.mainShots', maxInserts: 'cfg.cuts.maxInserts' }, message: 'S: 12-20 main shots and at most 2 inserts.' },
    { id: 'locked-decals', check: 'locked_decals', params: { roles: ['companion', 'hunter'], faceless: ['hunter'] }, message: "S/B4: the companion's face never changes or blinks; the patrol shows no face." },
    { id: 'hunter-gap', check: 'min_screen_gap', params: { role: 'hunter', others: ['hero', 'companion', 'other'], px: 'cfg.threat.minGapPx' }, message: 'S/A6: the patrol never touches anyone.' },
    { id: 'hunter-static', check: 'threat_static', params: { role: 'hunter', tolPx: 'cfg.threat.staticTolPx', exceptDo: ['walk', 'turn', 'run'] }, message: 'A6: a patrol meant to be still (listening, scanning) holds within 2 px; shots where it walks, turns or runs on purpose are skipped.' },
    { id: 'silence', check: 'silence_before_peak', params: { mark: 'peak', seconds: 'cfg.scare.silence' }, message: 'S/A2: 0.8-1.2 s of total silence before the peak.' },
    { id: 'peak', check: 'peak_loudest', params: { mark: 'peak' }, message: 'S/E1: the peak is the loudest sound in the video, the stinger quieter.' },
    { id: 'no-whisper', check: 'no_whisper', params: {}, message: 'Direction 5: no whispering.' },
    { id: 'label', check: 'label_present', params: { type: 'label' }, message: 'S: the top label "[SERIES] – PART [N]" from the first cut after the hook.' },
    { id: 'supply', check: 'tally_carries', params: { key: 'supply', type: 'counter' }, message: "S/A8: the supply counter starts at carry.yaml's count." },
  ],
};

export default format;
