"""One voice line from video.yaml to a finished 48 kHz clip with word times, cached by content hash.

    eng = Lines(resolved)                       # lazy Kokoro + recognizer
    r = eng.render(line_spec, force=False)      # {'y', 'words', 'heard', 'match', 'speed', 'voice', 'hash', 'cached', 'notes'}
    stem, spans = voice_stem(resolved, build)   # every line placed at its timeline t0 (stereo, picture length)

A line's keys (video.yaml beats[].lines[]): id, who, text, plus optional
  fit: <s>        render at the slowest speed (base .. cfg.voices.speed.cap) that fits; only when cfg.voices.fitSpeed
  fx / whisper / pitch   see voicefx.py (the format gates them)
  tts: <text>     what Kokoro is asked to say (a respelling; the captions keep `text`)
  phonemes: <ipa> Kokoro phonemes for the whole line (rendered as one clip)
  lead: <word>    a throwaway lead word cut off at its first pause (D2)
  pan / level     override the character's voice pan / add a level trim (dB)
The voice comes from the cast character's `voice: {kokoro, speed, tempo, fx, pan, level, pitch}` (tempo: a pitch-kept atempo
speed-up applied after the Kokoro render; 1 = none).
Cache: cache/tts/lines/<hash>.wav + .json; the hash covers every input, the config sections used and this code.
"""
import json
import re
from pathlib import Path

import numpy as np
import soundfile as sf

from audio import align, clean, dsp, tts, voicefx

HERE = Path(__file__).resolve().parent
CODE = dsp.code_hash(*(HERE / f for f in ('lines.py', 'tts.py', 'clean.py', 'voicefx.py', 'align.py', 'dsp.py')))
SR = dsp.SR


def words_of(text):
    return [w for w in text.split() if re.search(r'[A-Za-z0-9]', w)]


def voice_of(R, line):
    """The voice a line is spoken in: the speaker's own, or with `voice: <cast key>` a borrowed one (a copy: that
    character's exact voice, speed and chain; the line's own fx, e.g. wall, is added after it)."""
    who = line.get('voice') or line.get('who')
    c = R['cast'].get(who)
    if c is None:
        raise ValueError(f'{line["id"]}: {"voice" if line.get("voice") else "who"} "{who}" is not in the cast ({", ".join(R["cast"])})')
    v = dict(c['spec'].get('voice') or {})
    if not v.get('kokoro'):
        raise ValueError(f'{line["id"]}: character {c["character"]} has no voice.kokoro')
    v.setdefault('speed', R['cfg']['voices']['speed']['default'])
    return v


def line_pan(R, line):
    v = (R['cast'].get(line.get('voice') or line.get('who')) or {}).get('spec', {}).get('voice') or {}
    return float(line.get('pan', v.get('pan', 0.0)) or 0.0)


class Lines:
    def __init__(self, R):
        self.R, self.cfg = R, R['cfg']
        self.cache = Path(R['paths']['cache'])
        self.dir = self.cache / 'tts' / 'lines'
        self.dir.mkdir(parents=True, exist_ok=True)
        self.tts = tts.TTS(R['paths']['models'], self.cache, self.cfg)
        self.rec = None

    def asr(self):
        if self.rec is None:
            self.rec = align.recognizer(self.R['paths']['models'], self.cfg['voices'].get('asr', {}).get('threads', 2))
        return self.rec

    def key(self, line, voice, st, segs):
        V, T = self.cfg['voices'], self.cfg['timing']
        cfgpart = {k: V.get(k) for k in ('chain', 'compressor', 'trim', 'ellipsis', 'whisper', 'speed', 'fitSpeed', 'leadWord',
                                         'limiterReleaseMs', 'sampleRate', 'lang')}
        tempo = float(voice.get('tempo', 1) or 1)  # only a non-1 tempo enters the key (existing line caches stay valid)
        return dsp.key_hash('line', CODE, voice['kokoro'], voice['speed'] if tempo == 1 else [voice['speed'], tempo], segs, line.get('phonemes'), line.get('lead'),
                            [list(s[:2]) for s in st], line_pan(self.R, line), float(voice.get('level', 0) or 0) + float(line.get('level', 0) or 0),
                            line.get('fit'), cfgpart, T.get('sentenceGap'), self.tts.sig)

    def render(self, line, force=False):
        cfg, V = self.cfg, self.cfg['voices']
        voice = voice_of(self.R, line)
        st = voicefx.steps(cfg, voice, line)
        say = line.get('tts', line['text'])
        segs = [(line['phonemes'], None)] if line.get('phonemes') else clean.split(say)
        key = self.key(line, voice, st, segs)
        wav, meta = self.dir / f'{key}.wav', self.dir / f'{key}.json'
        if wav.exists() and meta.exists() and not force:
            m = json.loads(meta.read_text())
            y, _ = sf.read(str(wav), dtype='float64')
            return {**m, 'y': y, 'cached': True, 'hash': key, 'file': wav}

        sr24 = self.tts.sr
        notes = []
        pan = line_pan(self.R, line)
        level = float(voice.get('level', 0) or 0) + float(line.get('level', 0) or 0)

        def seg24(i, text, speed, share=None):
            raw, _ = self.tts.say(text if not line.get('phonemes') else '', voice['kokoro'], speed,
                                  phonemes=line.get('phonemes'), lead=line.get('lead') if i == 0 else None)
            tempo = float(voice.get('tempo', 1) or 1)
            if tempo != 1:  # voice.tempo: a pitch-kept speed-up after the render (clearer than a high Kokoro speed)
                raw = dsp.ffmpeg_filter(np.asarray(raw, np.float32), sr24, f'atempo={tempo:.5f}').astype(float)
            y = voicefx.apply24(st, raw, sr24, cfg, share)
            c, _ = clean.trim_clip(y, sr24, V['trim'])
            return clean.clip_fades(c, sr24, V['trim'])

        gap_s = {'sentence': self.cfg['timing'].get('sentenceGap', 0.15), 'ellipsis': V.get('ellipsis', {}).get('silence', 0.15)}
        gaps = [gap_s[g] for _, g in segs if g]

        def length(speed, share=None):
            return sum(len(seg24(i, t, speed, share)) for i, (t, _) in enumerate(segs)) / sr24 + sum(gaps)

        speed = float(voice['speed'])
        if line.get('fit'):
            if V.get('fitSpeed', True):
                speed, note = tts.fit_speed(length, speed, V['speed']['cap'], V['speed'].get('bisectSteps', 6), float(line['fit']))
                if note:
                    notes.append(note)
            elif length(speed) > float(line['fit']):
                notes.append(f'longer than fit {line["fit"]} s at the fixed speed {speed} (cfg.voices.fitSpeed is false)')

        share = None
        if any(s[0] == 'whisper' and s[1] == 'auto' for s in st):  # D2: the largest share the recognizer still hears fully
            for sh in V['whisper']['shares']:
                c24 = [seg24(i, t, speed, sh) for i, (t, _) in enumerate(segs)]
                ok = all(align.align(self.asr(), t if not line.get('phonemes') else line['text'], c, sr24)['match'] >= 1.0
                         for c, (t, _) in zip(c24, segs))
                share = sh
                if ok:
                    break
            notes.append(f'whisper share {share}')

        clips, infos = [], []
        for i, (t, _) in enumerate(segs):
            y48, info = clean.clean48(seg24(i, t, speed, share), cfg, pan=pan, level=level)
            clips.append(voicefx.post48(st, y48, f'{line["id"]}-{i}'))
            infos.append(info)
        y, starts = clean.join(clips, gaps)

        words, heard, got = [], [], 0.0
        for (t, _), c, s0 in zip(segs, clips, starts):
            r = align.align(self.asr(), t if not line.get('phonemes') else line['text'], c, SR)
            words += [{**w, 't0': round(w['t0'] + s0 / SR, 4), 't1': round(w['t1'] + s0 / SR, 4)} for w in r['words']]
            heard.append(r['heard'])
            got += r['match'] * len(r['words'])
        disp = words_of(line['text'])
        if len(disp) == len(words):
            for w, d in zip(words, disp):
                w['w'] = d
        else:
            notes.append(f'tts text has {len(words)} words, the line {len(disp)}: word anchors use the tts words')
        match = round(got / max(1, len(words)), 3)
        meta_d = {'words': [{k: w[k] for k in ('w', 't0', 't1')} for w in words], 'heard': ' '.join(h for h in heard if h),
                  'match': match, 'speed': speed, 'voice': f'{voice["kokoro"]} @{speed:g}, fx: {voicefx.describe(st)}',
                  'levels': infos, 'notes': notes}
        dsp.write_wav(wav, y, SR, 24)
        y, _ = sf.read(str(wav), dtype='float64')  # exactly as written (24-bit)
        meta.write_text(json.dumps(meta_d, indent=1))
        return {**meta_d, 'y': y, 'cached': False, 'hash': key, 'file': wav}


def picture_samples(R):
    tl = R['timeline']
    return int(round(tl['frames'] * SR / tl['fps']))


def voice_stem(R, build):
    """Every line clip placed at its timeline t0 at its pan (equal power, loudness kept on the bus) -> (stereo stem of the
    picture's length, [{id, who, t0, t1, i0, n, y}] in time order). Missing clips raise."""
    n = picture_samples(R)
    out = np.zeros((n, 2))
    spans = []
    spec_lines = {l['id']: l for b in R['spec'].get('beats', []) for l in b.get('lines', [])}
    for L in R['timeline']['lines']:
        if not L.get('wav'):
            raise FileNotFoundError(f'{L["id"]}: no measured clip (run the audio stage)')
        y, sr = sf.read(str(Path(build) / L['wav']), dtype='float64')
        assert sr == SR and y.ndim == 1, f'{L["wav"]}: expected 48 kHz mono'
        i0 = int(round(L['t0'] * SR))
        ys = dsp.stereo(y, line_pan(R, spec_lines.get(L['id'], {})))
        k = max(0, min(len(ys), n - i0))
        out[i0:i0 + k] += ys[:k]
        spans.append({'id': L['id'], 'who': L['who'], 't0': i0 / SR, 't1': (i0 + len(y)) / SR, 'i0': i0, 'n': len(y),
                      'cut': len(ys) - k})
    spans.sort(key=lambda s: s['t0'])
    return out, spans


def clear_stale(lines_dir, keep):
    for f in Path(lines_dir).glob('*.wav'):
        if f.stem not in keep:
            f.unlink()

