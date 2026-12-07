#!/usr/bin/env python3
"""Python entry point for the engine's audio, edit, QA and thumbnail stages.

    tools/animatic/.venv/bin/python engine/py.py <stage> <build_dir> [args...]

Reads <build_dir>/resolved.json (written by the Node CLI: merged config, cast, timeline, the video spec with every
time in seconds, and paths). Lines on stdout that start with "@@ " are short progress notes for the terminal; all
other output goes to the stage log. Exit 0 = pass, 1 = checks failed, anything else = crash.
"""
import importlib
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))  # modules import each other as packages rooted at engine/ (from audio import tts)

# stage -> "module:function"; each function takes (resolved: dict, build_dir: Path, args: list[str]) -> int
STAGES = {
    'audio': 'audio.stage:run_audio',            # render, clean and align every line -> audio/measured.json
    'voicetrack': 'audio.stage:run_voicetrack',  # place the lines on the timeline -> audio/voice.wav
    'mix': 'audio.stage:run_mix',                # voices + sfx + music + ambience, ducking, silences, master
    'export': 'export.stage:run_export',         # clips -> edit fx -> overlays -> captions -> final mp4
    'qa': 'qa.stage:run_qa',                     # core checks + the format's build-fail rules
    'thumb': 'export.thumb:run_thumb',           # thumbnail text, badge, ring and feed previews on a 3D still
    'sheet': 'export.sheets:run_sheet',          # contact sheets / key-frame sheets from frames + labels
}


def main(argv):
    if len(argv) < 2 or argv[0] not in STAGES:
        print(f"usage: py.py <{'|'.join(STAGES)}> <build_dir> [args]", file=sys.stderr)
        return 2
    stage, build = argv[0], Path(argv[1]).resolve()
    resolved = json.loads((build / 'resolved.json').read_text())
    mod, fn = STAGES[stage].split(':')
    return int(getattr(importlib.import_module(mod), fn)(resolved, build, argv[2:]) or 0)


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
