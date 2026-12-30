"""Speaks the script's narration with Kokoro, offline, and writes word timings.

The words come from section 4 of the demo script and from nowhere else.

  python tts.py audition                        one file per cast, to pick the narrator by ear
  python tts.py build am_michael bm_george      narrator voice, then the visitor's voice
"""

import json
import os
import re
import sys
from pathlib import Path

os.environ["HF_HUB_OFFLINE"] = "1"  # only voices that are already on this computer

import numpy as np
import soundfile as sf
from kokoro import KPipeline

RATE = 24_000
SPEED = 1.05  # keeps the cut under a minute
HERE = Path(__file__).parent
SCRIPT = HERE.parent / "docs" / "demo" / "2026-12-30-demo-script.md"
CASTS = {"cast-a": ("am_michael", "bm_george"), "cast-b": ("bm_george", "am_michael")}
# Spoken form only. Captions keep the script's spelling.
SPOKEN = {"FINAL": "final"}

_pipelines: dict[str, KPipeline] = {}


def narration() -> tuple[dict[str, str], str]:
    text = SCRIPT.read_text(encoding="utf-8")
    section = text.split("## 4 — Narration script", 1)[1].split("\n## ", 1)[0]
    lines = {scene: words for scene, words in re.findall(r"^\*\*(S\d)\*\* — (.+)$", section, re.M) if not words.startswith("(")}
    visitor = re.search(r"Visitor's line: (.+?)\.?$", section, re.M).group(1)
    return lines, visitor


def speak(text: str, voice: str) -> tuple[np.ndarray, list[dict]]:
    """Returns the audio and each word with its start and end, in seconds."""
    lang = voice[0]  # "a" American, "b" British
    pipeline = _pipelines.setdefault(lang, KPipeline(lang_code=lang, repo_id="hexgrad/Kokoro-82M"))
    for written, said in SPOKEN.items():
        text = text.replace(written, said)
    audio, words, offset = [], [], 0.0
    for result in pipeline(text, voice=voice, speed=SPEED, split_pattern=None):
        chunk = result.audio.numpy()
        for token in result.tokens:
            if token.start_ts is None or token.end_ts is None:
                if words:
                    words[-1]["word"] += token.text
                continue
            if words and not re.search(r"\w", token.text):
                words[-1]["word"] += token.text  # punctuation joins the word before it
                continue
            words.append({"word": token.text, "start": offset + token.start_ts, "end": offset + token.end_ts, "space": bool(token.whitespace)})
        audio.append(chunk)
        offset += len(chunk) / RATE
    return np.concatenate(audio), words


def audition() -> None:
    lines, visitor = narration()
    out = HERE / "out" / "samples"
    out.mkdir(parents=True, exist_ok=True)
    gap = np.zeros(int(RATE * 0.7), dtype=np.float32)
    for cast, (narrator, guest) in CASTS.items():
        parts = []
        for scene in sorted({*lines, "S3"}):
            audio, _ = speak(visitor if scene == "S3" else lines[scene], guest if scene == "S3" else narrator)
            print(f"{cast} {scene} {guest if scene == 'S3' else narrator}: {len(audio) / RATE:.2f}s")
            parts += [audio, gap]
        sf.write(out / f"{cast}.wav", np.concatenate(parts), RATE)


def build(narrator: str, guest: str) -> None:
    lines, visitor = narration()
    out = HERE / "public" / "voice"
    out.mkdir(parents=True, exist_ok=True)
    timings = {}
    for name, text, voice in [*((scene, words, narrator) for scene, words in lines.items()), ("visitor", visitor, guest)]:
        audio, words = speak(text, voice)
        sf.write(out / f"{name}.wav", audio, RATE)
        timings[name] = {"voice": voice, "seconds": len(audio) / RATE, "text": text, "words": words}
        print(f"{name} {voice}: {len(audio) / RATE:.2f}s")
    (out / "timings.json").write_text(json.dumps(timings, indent=2), encoding="utf-8")


if __name__ == "__main__":
    if sys.argv[1:] == ["audition"]:
        audition()
    elif len(sys.argv) == 4 and sys.argv[1] == "build":
        build(sys.argv[2], sys.argv[3])
    else:
        sys.exit(__doc__)
