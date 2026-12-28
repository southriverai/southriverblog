"""Measures how predictable a text is to a small language model.

    python predictability.py <folder with model.onnx and tokenizer.json> < passages.json > predictability.json

The model is SmolLM2-360M: https://huggingface.co/onnx-community/SmolLM2-360M-ONNX
Input is a list of {"text"}, output a list of 12 numbers for each. Needs numpy, onnxruntime and tokenizers.
"""
import json
import sys

import numpy as np
import onnxruntime
from tokenizers import Tokenizer

WARM_UP = 8  # the first tokens are hard to guess for any writer


def load(folder):
    tokenizer = Tokenizer.from_file(f"{folder}/tokenizer.json")
    session = onnxruntime.InferenceSession(f"{folder}/model.onnx")
    inputs = session.get_inputs()
    past = {i.name: np.zeros([1, i.shape[1], 0, i.shape[3]], dtype=np.float32) for i in inputs if i.name.startswith("past")}
    names = {i.name for i in inputs}

    def measure(text):
        ids = [0] + tokenizer.encode(text).ids
        x = np.array([ids], dtype=np.int64)
        feed = {"input_ids": x, "attention_mask": np.ones_like(x), "position_ids": np.arange(len(ids))[None], **past}
        logits = session.run(["logits"], {k: v for k, v in feed.items() if k in names})[0][0][:-1].astype(np.float64)
        logits -= logits.max(-1, keepdims=True)
        logp = logits - np.log(np.exp(logits).sum(-1, keepdims=True))
        p = np.exp(logp)
        actual = logp[np.arange(len(ids) - 1), ids[1:]]
        rank = (logp > actual[:, None]).sum(-1)
        entropy = -(p * logp).sum(-1)
        variance = (p * logp**2).sum(-1) - entropy**2
        actual, rank, entropy, variance = (v[WARM_UP:] for v in (actual, rank, entropy, variance))
        return [float(v) for v in (
            -actual.mean(),  # surprise
            entropy.mean(),  # surprise the model expected
            -actual.mean() / entropy.mean(),
            (actual + entropy).sum() / np.sqrt(variance.sum()),
            actual.std(),
            (rank == 0).mean(),  # share of first guesses that were right
            (rank < 10).mean(),
            (rank < 100).mean(),
            (rank >= 1000).mean(),
            np.log1p(rank).mean(),
            np.median(-actual),
            np.abs(np.diff(actual)).mean(),  # jumps from easy to hard words
        )]

    return measure


if __name__ == "__main__":
    measure = load(sys.argv[1])
    json.dump([measure(p["text"]) for p in json.load(sys.stdin)], sys.stdout)
