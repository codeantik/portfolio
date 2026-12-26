# /// script
# requires-python = ">=3.11,<3.12"
# dependencies = ["chatterbox-tts==0.1.7", "setuptools<81"]
# ///
"""Performs voice.json with Chatterbox (local, MIT) into voice/<id>.wav:  uv run --script voice.py [id ...]

Every line is its own unbroken take. `drama` pushes the emotion, a lower `pace` slows the delivery down and `seed` picks the take:
not happy with a line? Change its seed and run it again. `from` and `until` (seconds) drop a stray breath or word the model added,
and `rests` holds a pause for longer: [[seconds into the line, extra seconds]]. The output carries Chatterbox's inaudible AI watermark."""
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

here = Path(__file__).parent


def tidy(clip, rate):
    """Trims the silence around a take, softens both ends and evens out the level between lines."""
    step = rate // 100
    level = np.array([np.sqrt((clip[i:i + step] ** 2).mean()) for i in range(0, len(clip) - step, step)])
    loud = np.flatnonzero(level > 0.01)
    start, end = max(loud[0] * step - step * 3, 0), min((loud[-1] + 1) * step + step * 12, len(clip))
    clip = clip[start:end].copy()
    clip[:step] *= np.linspace(0, 1, step)
    clip[-step * 8:] *= np.linspace(1, 0, step * 8) ** 2
    clip *= 0.16 / np.sqrt(np.mean(np.sort(level)[-max(len(level) // 4, 1):] ** 2))
    return clip * min(1, 0.95 / np.abs(clip).max())


if __name__ == "__main__":
    import torch
    from chatterbox.tts import ChatterboxTTS

    device = "mps" if torch.backends.mps.is_available() else "cpu"
    load = torch.load
    torch.load = lambda *a, **k: load(*a, **{**k, "map_location": torch.device(device)})  # the weights were saved on a GPU
    model = ChatterboxTTS.from_pretrained(device=device)
    (here / "voice").mkdir(exist_ok=True)
    for line in json.loads((here / "voice.json").read_text())["lines"]:
        if sys.argv[1:] and line["id"] not in sys.argv[1:]:
            continue
        torch.manual_seed(line["seed"])
        take = model.generate(line["say"], audio_prompt_path=str(here / "voice-reference.wav"), exaggeration=line["drama"], cfg_weight=line["pace"], temperature=line["heat"])
        clip = tidy(take.squeeze(0).cpu().numpy()[int(line.get("from", 0) * model.sr):int(line.get("until", 99) * model.sr)], model.sr)
        for at, extra in reversed(line.get("rests", [])):
            clip = np.insert(clip, int(at * model.sr), np.zeros(int(extra * model.sr)))
        sf.write(here / "voice" / f"{line['id']}.wav", clip, model.sr, subtype="PCM_16")
        print(f"{len(clip) / model.sr:5.2f} s  {line['id']}", flush=True)
        if device == "mps":
            torch.mps.empty_cache()  # or every line keeps its memory
