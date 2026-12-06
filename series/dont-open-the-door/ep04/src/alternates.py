# Part 4, question 13 (DECIDED, "Just do what you think is best", 2026-12-06: both rewordings are in the voice track):
# the as-written lines are the alternates now. Step 2's own renders of them were moved, unchanged, into
# audio/alternates/<beat>_<SPEAKER>_s<n>_as_written.wav by src/q13_swap.py; this measures them exactly as the track's
# lines are measured (voice_lines.py's meters, the offline recognizer) against the track as it is now. They are never
# placed in the voice track. A missing file is rendered (voice_lines.py's fixed-sentence mode: the speaker's one voice
# and speed, D3's chain), never a file that is there.
#
#   OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep04/src/alternates.py
#
# Run it after voice_lines.py (it reads the measured track: audio/timing.json and audio/lines/manifest.json) and before
# build.py, which checks alternates.json against data.py's Q13_REWORDED and the track's runtime.
# Writes alternates.json: each alternate's clip length against the clip in the track, how putting it back would move
# its beat and the cuts after it, the runtime, the beat's words per second, and what the recognizer heard (the clip
# alone, and the whole beat with it in place).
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
RENDER_KEYS = ('kokoro', 'speed', 'fx', 'copies', 'tts_text', 'tts_lead', 'tts_phonemes', 'limiter_db')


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
    prev_f = out_dir / 'alternates.json'
    prev = {a['key']: a for a in json.loads(prev_f.read_text())['alternates']} if prev_f.exists() else {}
    todo = []
    for key, bid, n, spk, text in cfg.ALTERNATES:
        f = out_dir / f"{bid}_{spk}_s{n}_as_written.wav"
        p = prev.get(key.replace('_alt', ''))
        keep = f.exists() and p is not None and p['text'] == text and p['file'] == f"alternates/{f.name}"
        todo.append((key, bid, n, spk, text, f, p if keep else None))
    L = VL.PlaceOnly() if all(t[-1] for t in todo) else VL.Lines(cfg)  # the recognizer only, unless one must render
    res, delta_all = [], 0.0
    for key, bid, n, spk, text, f, p in todo:
        b, tb = beats[bid], tj['beats'][bid]
        tr = next(m for m in manifest if m['beat'] == bid and m['sentence'] == n)  # the line in the track
        assert tr['speaker'] == spk and tr['text'] != text, (key, tr['speaker'], tr['text'])
        pan = VL.clip_pan(cfg, b, spk)
        if p is not None:  # the kept render, exactly as it is
            y = sf.read(f, dtype='float32')[0]
            info, source = {k: p[k] for k in RENDER_KEYS}, p['source']
        else:
            y, info = VL.fixed_clip(L, cfg, spk, text, key, pan)
            sf.write(f, y.astype(np.float32), SR, subtype='PCM_24')
            y, source = sf.read(f, dtype='float32')[0], 'rendered by src/alternates.py'
        ok, heard = VL.heard_every_word(L, y, text, SR)
        lufs, tp = VL.bus_meter(y, VL.pan_gains(pan))
        lufs_speech = VL.speech_lufs(y)
        clip, clip_tr = len(y) / SR, tr['dur']
        delta = round(cs(clip) - cs(clip_tr), 2)  # what the beat's length would change by, as the layout places it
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
        words_tr = sum(VL.n_words(c['text']) for c in tb['clips'])
        words_alt = sum(VL.n_words(s_) for s_ in sents)
        dur_tr, dur_alt = tb['dur'], round(tb['dur'] + delta, 2)
        # the cuts that would move: in-beat cuts on a word of a later sentence, and every beat boundary after it
        moves = []
        for c in tj['cuts']:
            if c['t'] <= tb['start'] + 1e-6:
                continue
            if c['t'] < tb['end'] - 1e-6 and 'word' in c:  # an in-beat cut on a word
                k_w = next(k for k, cc in enumerate(tb['clips'], 1) if cc['start'] - 1e-6 <= c['t'] <= cc['end'] + 0.05)
                if k_w > n:
                    moves.append(f"{c['what']}: {c['t']:.2f} -> {c['t'] + delta:.2f} s")
                elif k_w == n:
                    moves.append(f"{c['what']}: in the reworded sentence, re-aligned")
        later = [k for k, x in tj['beats'].items() if x['start'] > tb['start'] + 1e-6]
        if later:
            moves.append(f"{later[0]}-{later[-1]} and every cut in them {delta:+.2f} s ({later[0]} starts "
                         f"{tj['beats'][later[0]]['start']:.2f} -> {tj['beats'][later[0]]['start'] + delta:.2f} s)")
        res.append(dict(
            key=key.replace('_alt', ''), file=f"alternates/{f.name}", beat=bid, sentence=n, speaker=spk,
            text=text, in_track=tr['text'], clip=round(clip, 4), track_clip=round(clip_tr, 4), delta=delta,
            beat_dur_track=dur_tr, beat_dur=dur_alt, words_track=words_tr, words=words_alt,
            beat_wps_track=round(words_tr / dur_tr, 3), beat_wps=round(words_alt / dur_alt, 3),
            sentence_words=VL.n_words(text), cut_moves='; '.join(moves) or 'none', runtime=round(total + delta, 2),
            heard=heard, heard_ok=ok, heard_beat=heard_b, heard_beat_ok=ok_b, lufs=round(lufs_speech, 3),
            lufs_padded=round(lufs, 3), true_peak_dbtp=round(tp, 2), pan=pan, **info, source=source, placed=False))
        r = res[-1]
        print(f"{key}: '{text}' {clip:.3f} s vs the track's '{tr['text']}' {clip_tr:.3f} s ({delta:+.2f} s); {bid} "
              f"{dur_tr:.2f} -> {dur_alt:.2f} s, {r['beat_wps_track']:.2f} -> {r['beat_wps']:.2f} w/s; runtime "
              f"{total:.2f} -> {r['runtime']:.2f} s; clip heard {'ok' if ok else 'XX'} {heard!r}; whole beat "
              f"{'ok' if ok_b else 'XX'} {heard_b!r}; {lufs_speech:.3f} LUFS, {tp:.2f} dBTP ({source})")
        print('   moves:', r['cut_moves'])
    out = dict(
        note="Question 13 decided (the creator: \"Just do what you think is best\", 2026-12-06): both rewordings are in "
             "the voice track. These are the as-written lines, step 2's own renders kept aside unchanged, measured "
             "like the track's lines against the track as it is; NOT placed in the voice track.",
        story_version=tj['story_version'], runtime_track=total, runtime_both=round(total + delta_all, 2),
        alternates=res)
    prev_f.write_text(json.dumps(out, indent=1, ensure_ascii=False) + '\n')
    print(f"both: runtime {out['runtime_both']:.2f} s; wrote {prev_f}")


if __name__ == '__main__':
    main()
