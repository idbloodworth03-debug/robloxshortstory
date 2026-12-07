"""The audio stages (called by engine/py.py with resolved.json; times are already seconds).

    py.py audio <build>        render, clean and align every line -> audio/lines/<id>.wav, audio/measured.json,
                               audio/report.json (stats for the Node summary). --force ignores the line cache.
    py.py voicetrack <build>   every line at its timeline t0 -> audio/voice.wav (48 kHz 24-bit stereo, picture length)
    py.py mix <build>          voices + sfx + music + ambience, ducking, silences, master -> mix/ (see mix.py)

"@@ " lines are terminal notes; exit 0 pass, 1 checks failed.
"""
import json
import shutil
import time

from audio import dsp
from audio.lines import Lines, clear_stale, voice_stem, words_of


def run_audio(R, build, args):
    t_start = time.time()
    force = '--force' in args
    ldir = build / 'audio' / 'lines'
    ldir.mkdir(parents=True, exist_ok=True)
    eng = Lines(R)
    spec_lines = [(b['id'], l) for b in R['spec'].get('beats', []) for l in b.get('lines', [])]
    measured, rows, errors = {}, [], []
    for i, (bid, l) in enumerate(spec_lines):
        try:
            r = eng.render(l, force)
        except Exception as e:  # one bad line does not stop the others
            errors.append(f'{l.get("id")}: {e}')
            print(f'@@ FAIL {l.get("id")}: {e}')
            continue
        dst = ldir / f'{l["id"]}.wav'
        shutil.copyfile(r['file'], dst)
        dur = len(r['y']) / dsp.SR
        measured[l['id']] = {'dur': round(dur, 6), 'wav': str(dst.relative_to(build)), 'words': r['words'], 'heard': r['heard'],
                             'match': r['match'], 'speed': r['speed'], 'voice': r['voice'], 'hash': r['hash']}
        n = len(words_of(l['text']))
        rows.append({'id': l['id'], 'beat': bid, 'who': l.get('who'), 'text': l['text'], 'cached': r['cached'], 'dur': round(dur, 3),
                     'words': n, 'speed': r['speed'], 'voice': r['voice'], 'match': r['match'], 'heard': r['heard'],
                     'notes': r.get('notes', []), 'levels': r.get('levels', [])})
        print(f"{l['id']} {l.get('who')}: {'cached' if r['cached'] else 'rendered'} {dur:.3f} s, {r['voice']}, match {r['match']:.0%}, "
              f"heard '{r['heard']}'{'; ' + '; '.join(r['notes']) if r.get('notes') else ''}")
        if (i + 1) % 5 == 0 or i + 1 == len(spec_lines):
            print(f'@@ lines {i + 1}/{len(spec_lines)}')
    clear_stale(ldir, set(measured))
    (build / 'audio' / 'measured.json').write_text(json.dumps({'lines': measured}, indent=1))
    rep = {'lines': rows, 'errors': errors, 'rendered': sum(not r['cached'] for r in rows), 'cached': sum(r['cached'] for r in rows),
           'tts_renders': eng.tts.renders, 'seconds': round(time.time() - t_start, 2)}
    (build / 'audio' / 'report.json').write_text(json.dumps(rep, indent=1))
    print(f"@@ {len(rows)} lines: {rep['rendered']} rendered, {rep['cached']} cached ({rep['tts_renders']} Kokoro renders) in {rep['seconds']} s")
    return 1 if errors else 0


def run_voicetrack(R, build, args):
    stem, spans = voice_stem(R, build)
    out = build / 'audio' / 'voice.wav'
    dsp.write_wav(out, stem, dsp.SR, R['cfg']['mix'].get('bitDepth', 24))
    cut = [s['id'] for s in spans if s['cut']]
    print(f'@@ voice.wav: {len(spans)} lines, {len(stem) / dsp.SR:.3f} s ({len(stem)} samples = {R["timeline"]["frames"]} frames)'
          + (f'; CUT at the end: {", ".join(cut)}' if cut else ''))
    return 1 if cut else 0


def run_mix(R, build, args):
    from audio import mix
    return mix.run(R, build, args)

