# The film

The walkthrough on the product home is filmed from the real app. Nothing is edited by hand, so it can be made again after any change.

```sh
npm run build && npm run demo
```

It takes about four minutes. `demo/daymark-walkthrough.mp4` is the full size, which Git ignores. `public/assets/film/` gets the smaller film, its first picture, and the captions. `docs/guide/images/` gets the pictures in the walkthrough.

## How it works

1. `scripts/narration.mjs` holds what is said at each step.
2. `scripts/voice.py` speaks it and reports how long every sentence takes.
3. `scripts/demo.mjs` runs `tests/journey.mjs`, the same steps the tests run, slowly and with a visible pointer. It waits for each sentence to end.
4. The sound is laid over the picture, and the captions are written from the same words and times.

To change what is said, edit the narration and run it again. If a step of the journey breaks, there is no film: it is also a test.

## The voice

The voice is [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), an open model under the Apache 2.0 licence, run through [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx). It runs on your computer and sends nothing anywhere. It is a synthetic voice, and the product home says so.

Set it up once. It needs [uv](https://docs.astral.sh/uv/) and about 700 MB.

```sh
mkdir -p ~/.cache/daymark-voice && cd ~/.cache/daymark-voice
uv venv --python 3.12 venv
uv pip install --python venv/bin/python kokoro-onnx soundfile
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
```

Without it, `npm run demo` still makes a silent film and leaves the one on the product home alone.
