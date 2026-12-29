"""Speaks the film's narration with Kokoro, an open voice model that runs on this computer. Nothing is sent anywhere.

Reads {"out": folder, "lines": {name: [sentence, ...]}} and writes one .wav for each name.
Prints {name: [[start, end, sentence], ...]} in seconds, for the captions.

Set it up once. It needs uv and about 700 MB:
  mkdir -p ~/.cache/daymark-voice && cd ~/.cache/daymark-voice
  uv venv --python 3.12 venv && uv pip install --python venv/bin/python kokoro-onnx soundfile
  curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
  curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
"""
import json
import os
import sys

import numpy as np
import soundfile
from kokoro_onnx import Kokoro

home = os.environ.get("DAYMARK_VOICE", os.path.expanduser("~/.cache/daymark-voice"))
voice = Kokoro(f"{home}/kokoro-v1.0.onnx", f"{home}/voices-v1.0.bin")
job = json.load(sys.stdin)
times = {}
for name, sentences in job["lines"].items():
    parts, spoken, at = [], [], 0.0
    for sentence in sentences:
        sound, rate = voice.create(sentence, voice=job.get("voice", "af_heart"), speed=0.96, lang="en-us")
        loud = np.flatnonzero(np.abs(sound) > 0.004)
        sound = sound[max(0, loud[0] - rate // 50): loud[-1] + rate // 12]
        length = len(sound) / rate
        spoken.append([round(at, 3), round(at + length, 3), sentence])
        pause = np.zeros(int(rate * 0.32), dtype=sound.dtype)
        parts += [sound, pause]
        at += length + len(pause) / rate
    soundfile.write(f"{job['out']}/{name}.wav", np.concatenate(parts), rate)
    times[name] = spoken
json.dump(times, sys.stdout)
