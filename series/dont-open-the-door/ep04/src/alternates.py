# Part 4, question 13 (open, asked again at the look stop): the two rewordings, rendered, cleaned, checked and
# measured exactly as the track's lines are (voice_lines.py's fixed-sentence mode: the speaker's one voice and speed,
# D3's chain, the offline recognizer), then kept aside in audio/alternates/. They are never placed in the voice track.
#
#   OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep04/src/alternates.py
#
# Run it after voice_lines.py (it reads the measured track: audio/timing.json and audio/lines/manifest.json) and
# before build.py, which checks alternates.json against data.py's Q13_ALTERNATES and the track's runtime.
# Writes audio/alternates/<beat>_<SPEAKER>_s<n>_alt.wav (48 kHz, 24-bit, like audio/lines) and alternates.json: each
# alternate's clip length against the as-written clip, how it moves its beat and the cuts after it, the runtime, the
# beat's words per second, and what the recognizer heard (the clip alone, and the whole beat with it in place).
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[4]
EP = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools' / 'animatic'))
sys.path.insert(0, str(EP / 'src'))
import voice_lines as VL  # noqa: E402

cfg = VL.load_config(EP)
D = cfg.D
SR = VL.SR48


def cs(x):
    """A clip's length as the layout places it (voice_lines rounds every clip to the centisecond)."""
    return round(x, 2)


def main():
    tj = json.loads((EP / 'audio' / 'timing.json').read_text())
    manifest = json.loads((EP / 'audio' / 'lines' / 'manifest.json').read_text())
    beats = {b['id']: b for b in json.loads((EP / 'beats.json').read_text())['beats']}
    total = tj['runtime']
    out_dir = EP / 'audio' / 'alternates'
    out_dir.mkdir(parents=True, exist_ok=True)
    L = VL.Lines(cfg)
    res, delta_all = [], 0.0
    for key, bid, n, spk, text in cfg.ALTERNATES:
        b, tb = beats[bid], tj['beats'][bid]
        aw = next(m for m in manifest if m['beat'] == bid and m['sentence'] == n)
        assert aw['speaker'] == spk, (key, aw['speaker'], spk)
        pan = VL.clip_pan(cfg, b, spk)
        y, info = VL.fixed_clip(L, cfg, spk, text, key, pan)
        ok, heard = VL.heard_every_word(L, y, text, SR)
        lufs, tp = VL.bus_meter(y, VL.pan_gains(pan))
        lufs_speech = VL.speech_lufs(y)
        fname = f"{bid}_{spk}_s{n}_alt.wav"
        sf.write(out_dir / fname, y.astype(np.float32), SR, subtype='PCM_24')
        clip, clip_aw = len(y) / SR, aw['dur']
        delta = round(cs(clip) - cs(clip_aw), 2)  # what the beat's length changes by, as the layout places it
        delta_all += delta
        # the whole beat with the alternate in place: the track's own clips, on the beat's own silences
        segs, sents = [np.zeros(int(round(b['lead'] * SR)))], []
        for k, c in enumerate(tb['clips'], 1):
            if k == n:
                z, s_ = y, text
            else:
                z, _ = sf.read(EP / 'audio' / 'lines' / c['file'], dtype='float64')
                s_ = c['text']
            sents.append(s_)
            segs.append(np.concatenate([z, np.zeros(max(0, int(round(cs(len(z) / SR) * SR)) - len(z)))]))
            if k < len(tb['clips']):
                segs.append(np.zeros(int(round(tb['gaps'][k - 1] * SR))))
        segs.append(np.zeros(int(round(b['tail'] * SR))))
        beat_audio = np.concatenate(segs)
        beat_text = ' '.join(sents)
        ok_b, heard_b = VL.heard_every_word(L, beat_audio, beat_text, SR)
        words_aw = sum(VL.n_words(c['text']) for c in tb['clips'])
        words_alt = sum(VL.n_words(s_) for s_ in sents)
        dur_aw, dur_alt = tb['dur'], round(tb['dur'] + delta, 2)
        # the cuts that move: in-beat cuts on a word of a later sentence, and every beat boundary after it
        moves = []
        for c in tj['cuts']:
            if c['t'] <= tb['start'] + 1e-6:
                continue
            if c['t'] < tb['end'] - 1e-6 and 'word' in c:  # an in-beat cut on a word
                k_w = next(k for k, cc in enumerate(tb['clips'], 1) if cc['start'] - 1e-6 <= c['t'] <= cc['end'] + 0.05)
                if k_w > n:
                    moves.append(f"{c['what']}: {c['t']:.2f} -> {c['t'] + delta:.2f} s")
                elif k_w == n:
                    moves.append(f"{c['what']}: in the reworded sentence, re-aligned at step 5")
        later = [k for k, x in tj['beats'].items() if x['start'] > tb['start'] + 1e-6]
        if later:
            moves.append(f"{later[0]}-{later[-1]} and every cut in them {delta:+.2f} s ({later[0]} starts "
                         f"{tj['beats'][later[0]]['start']:.2f} -> {tj['beats'][later[0]]['start'] + delta:.2f} s)")
        res.append(dict(
            key=key.replace('_alt', ''), file=f"alternates/{fname}", beat=bid, sentence=n, speaker=spk,
            text=text, as_written=aw['text'], clip=round(clip, 4), as_written_clip=round(clip_aw, 4), delta=delta,
            beat_dur_as_written=dur_aw, beat_dur=dur_alt, words_as_written=words_aw, words=words_alt,
            beat_wps_as_written=round(words_aw / dur_aw, 3), beat_wps=round(words_alt / dur_alt, 3),
            sentence_words=VL.n_words(text), cut_moves='; '.join(moves) or 'none', runtime=round(total + delta, 2),
            heard=heard, heard_ok=ok, heard_beat=heard_b, heard_beat_ok=ok_b, lufs=round(lufs_speech, 3),
            lufs_padded=round(lufs, 3), true_peak_dbtp=round(tp, 2), pan=pan, kokoro=info['kokoro'],
            speed=info['speed'], fx=info['fx'], tts_text=info['tts_text'], tts_lead=info['tts_lead'],
            tts_phonemes=info['tts_phonemes'], limiter_db=info['limiter_db'], placed=False))
        r = res[-1]
        print(f"{key}: '{text}' {clip:.3f} s vs '{aw['text']}' {clip_aw:.3f} s ({delta:+.2f} s); {bid} "
              f"{dur_aw:.2f} -> {dur_alt:.2f} s, {r['beat_wps_as_written']:.2f} -> {r['beat_wps']:.2f} w/s; runtime "
              f"{total:.2f} -> {r['runtime']:.2f} s; clip heard {'ok' if ok else 'XX'} {heard!r}; whole beat "
              f"{'ok' if ok_b else 'XX'} {heard_b!r}; {lufs_speech:.3f} LUFS, {tp:.2f} dBTP")
        print('   moves:', r['cut_moves'])
    out = dict(
        note="Question 13's rewordings (open; asked again at the look stop). Rendered, cleaned (D3), checked and "
             "measured like the track's lines; NOT placed in the voice track. The track carries the as-written lines.",
        story_version=tj['story_version'], runtime_as_written=total, runtime_both=round(total + delta_all, 2),
        alternates=res)
    (out_dir / 'alternates.json').write_text(json.dumps(out, indent=1, ensure_ascii=False) + '\n')
    print(f"both: runtime {out['runtime_both']:.2f} s; wrote {out_dir / 'alternates.json'}")


if __name__ == '__main__':
    main()
