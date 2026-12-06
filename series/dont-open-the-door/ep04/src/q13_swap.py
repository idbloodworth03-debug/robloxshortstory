# Part 4, question 13 DECIDED (the creator: "Just do what you think is best", 2026-12-06): the two rewordings go into the
# voice track. This one-off swaps the clip FILES and prepares the track for voice_lines.py's --place-only; it renders
# nothing and changes no other clip.
#
#   OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep04/src/q13_swap.py
#   python3 series/dont-open-the-door/ep04/src/build.py          (beats.json with the reworded sentences; it fails its
#                                                                   timing checks until the track is re-placed)
#   OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python tools/animatic/voice_lines.py series/dont-open-the-door/ep04 \
#       --place-only --update-data
#   OMP_NUM_THREADS=2 tools/animatic/.venv/bin/python series/dont-open-the-door/ep04/src/alternates.py
#   python3 series/dont-open-the-door/ep04/src/build.py
#
# What it does, for B08_s1 and B14_s1 (data.py Q13_REWORDED):
#   1. audio/lines/<beat>_NARRATOR_s1.wav (step 2's as-written render) -> audio/alternates/<beat>_NARRATOR_s1_as_written.wav
#      (a byte copy: it is the alternate now);
#   2. audio/alternates/<beat>_NARRATOR_s1_alt.wav (the reworded line, rendered, cleaned (D3), checked by the recognizer
#      and measured at step 2 exactly like the track's lines) -> audio/lines/<beat>_NARRATOR_s1.wav (a byte copy), and
#      the _alt file is removed;
#   3. audio/voice-track.wav: the old clip's samples are replaced by the new clip's, at the SAME start (t0), and the track
#      is padded with silence to the new runtime (voice_lines.py --place-only keeps a track's length, so the new length
#      is set here); every other sample is copied as it is;
#   4. audio/lines/manifest.json: those two entries take the new clip's text, end, length, render settings and what the
#      recognizer heard (from audio/alternates/alternates.json, measured at step 2);
#   5. audio/alternates/alternates.json: the kept as-written renders with their render settings (the limiter's gain
#      reduction can't be read back from a file), for src/alternates.py to measure.
# voice_lines.py --place-only then moves every clip's samples, exactly as they sit in this track, to the new layout
# (B08's first clip 0.27 s shorter, B14's 0.34 s longer), and redoes the loudness readings, the word times, the
# whole-beat recognizer check, the cuts, timing.json and the chart.
import json
import shutil
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[4]
EP = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools' / 'animatic'))
import voice_lines as VL  # noqa: E402

SR = VL.SR48
SWAP = [  # (key, beat, sentence, speaker, the as-written line, the reworded line): data.py Q13_REWORDED
    ("B08_s1", "B08", 1, "NARRATOR", "Light holds it, even with nobody here.", "Light holds it, even when we're gone."),
    ("B14_s1", "B14", 1, "NARRATOR", "One second of dark, with Brody as bait.", "The plan: one second of dark, Brody as bait."),
]


def main():
    lines_dir, alt_dir = EP / 'audio' / 'lines', EP / 'audio' / 'alternates'
    manifest = json.loads((lines_dir / 'manifest.json').read_text())
    alts = {a['key']: a for a in json.loads((alt_dir / 'alternates.json').read_text())['alternates']}
    timing = json.loads((EP / 'audio' / 'timing.json').read_text())
    track, sr = sf.read(EP / 'audio' / 'voice-track.wav', dtype='float64', always_2d=True)
    assert sr == SR and len(track) == int(round(timing['runtime'] * SR)), 'the voice track is not timing.json\'s'
    delta, kept = 0.0, []
    for key, bid, n, spk, as_written, line in SWAP:
        m = next(x for x in manifest if x['beat'] == bid and x['sentence'] == n)
        a = alts[key]
        if m['text'] != as_written:
            raise SystemExit(f'{key}: the track already carries {m["text"]!r}: nothing to swap')
        assert a['text'] == line and a['as_written'] == as_written and a['speaker'] == spk == m['speaker'], key
        assert a['kokoro'] == m['kokoro'] and a['speed'] == m['speed'] and a['fx'] == m['fx'] and a['pan'] == m['pan'], key
        assert a['heard_ok'], (key, 'the reworded clip was not heard in full')
        old_f, new_f = lines_dir / m['file'], EP / 'audio' / a['file']
        kept_f = alt_dir / f"{bid}_{spk}_s{n}_as_written.wav"
        y_old = sf.read(old_f, dtype='float64')[0]
        y_new, sr_new = sf.read(new_f, dtype='float64')
        info = sf.info(new_f)
        assert sr_new == SR and info.channels == 1 and info.subtype == 'PCM_24', (key, info)
        # 1-2. the files (byte copies)
        shutil.copyfile(old_f, kept_f)
        shutil.copyfile(new_f, old_f)
        new_f.unlink()
        # 3. the track: the old clip out, the new one in at the same start
        i0 = int(round(m['t0'] * SR))
        g = VL.pan_gains(m['pan'])
        seg = track[i0:i0 + len(y_old)]
        assert np.abs(seg - y_old[:, None] * g[None, :]).max() <= 3 * 2.0 ** -23, (key, 'the track does not hold it')
        track[i0:i0 + len(y_old)] = 0.0
        nxt = min((x['t0'] for x in manifest if x['t0'] > m['t0']), default=timing['runtime'])
        assert m['t0'] + len(y_new) / SR < nxt, (key, 'the new clip would run into the next one at the old start')
        track[i0:i0 + len(y_new)] += y_new[:, None] * g[None, :]
        # 4. the kept render's settings (they can't be read back from the file; src/alternates.py measures the rest)
        kept.append(dict(key=key, file=f"alternates/{kept_f.name}", beat=bid, sentence=n, speaker=spk, text=as_written,
                         in_track=line, pan=m['pan'], kokoro=m['kokoro'], speed=m['speed'], fx=m['fx'],
                         copies=m['copies'], tts_text=m['tts_text'], tts_lead=m['tts_lead'],
                         tts_phonemes=m['tts_phonemes'], limiter_db=m['limiter_db'], placed=False,
                         source="step 2's render of the as-written line (audio/lines/" + m['file'] + "), moved here "
                                "unchanged by src/q13_swap.py"))
        # 5. the manifest entry
        m.update(text=line, t1=round((i0 + len(y_new)) / SR, 4), dur=round(len(y_new) / SR, 4),
                 tts_text=a['tts_text'], tts_lead=a['tts_lead'], tts_phonemes=a['tts_phonemes'],
                 limiter_db=a['limiter_db'], heard=a['heard'], heard_ok=a['heard_ok'])
        d = round(round(len(y_new) / SR, 2) - round(len(y_old) / SR, 2), 2)
        delta += d
        print(f"{key}: {as_written!r} {len(y_old) / SR:.4f} s -> {line!r} {len(y_new) / SR:.4f} s ({d:+.2f} s); "
              f"kept aside as {kept_f.relative_to(EP)}")
    runtime = round(timing['runtime'] + delta, 2)
    n_new = int(round(runtime * SR))
    out = np.zeros((n_new, 2))
    out[:min(n_new, len(track))] = track[:n_new]
    assert not track[n_new:].any(), 'the track would lose sound at its end'
    sf.write(EP / 'audio' / 'voice-track.wav', out.astype(np.float32), SR, subtype='PCM_24')
    (lines_dir / 'manifest.json').write_text(json.dumps(manifest, indent=1))
    (alt_dir / 'alternates.json').write_text(json.dumps(dict(
        note="Swapped by src/q13_swap.py; not measured yet: run src/alternates.py.", alternates=kept),
        indent=1, ensure_ascii=False) + '\n')
    print(f"runtime {timing['runtime']:.2f} -> {runtime:.2f} s ({delta:+.2f} s); now run voice_lines.py --place-only "
          f"--update-data, then src/alternates.py and src/build.py")


if __name__ == '__main__':
    main()
