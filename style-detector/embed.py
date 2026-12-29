"""Turns every passage into numbers with a pretrained model, and saves them in data/embeddings/.

    node passages.mjs | python embed.py minilm <folder with model.onnx and tokenizer.json>
    node passages.mjs | python embed.py style <folder with model.safetensors, config.json and tokenizer.json>

- minilm: all-MiniLM-L6-v2, which captures meaning.
  https://chroma-onnx-models.s3.amazonaws.com/all-MiniLM-L6-v2/onnx.tar.gz
- style: StyleDistance (Patel and others, 2024), a RoBERTa trained to capture style and ignore the topic.
  https://huggingface.co/StyleDistance/styledistance

Needs numpy, onnxruntime and tokenizers<1. A long passage is read in windows, and the windows averaged.
"""
import json
import math
import sys
from pathlib import Path

import numpy as np
from tokenizers import Tokenizer


def load_onnx(folder: Path):
    import onnxruntime

    session = onnxruntime.InferenceSession(str(folder / "model.onnx"))
    wanted = {i.name for i in session.get_inputs()}

    def run(ids):
        x = np.array([ids], dtype=np.int64)
        feed = {"input_ids": x, "attention_mask": np.ones_like(x), "token_type_ids": np.zeros_like(x)}
        return session.run(None, {k: v for k, v in feed.items() if k in wanted})[0][0]

    return run


def load_roberta(folder: Path):
    """RoBERTa in plain numpy, so that this doesn't need PyTorch."""
    raw = (folder / "model.safetensors").read_bytes()
    start = 8 + int.from_bytes(raw[:8], "little")
    w = {}
    for name, t in json.loads(raw[8:start]).items():
        if name == "__metadata__" or t["dtype"] not in ("BF16", "F32"):
            continue
        a, b = (start + o for o in t["data_offsets"])
        if t["dtype"] == "BF16":
            v = (np.frombuffer(raw[a:b], "<u2").astype("<u4") << 16).view("<f4")
        else:
            v = np.frombuffer(raw[a:b], "<f4")
        w[name.removeprefix("roberta.")] = v.reshape(t["shape"])
    config = json.loads((folder / "config.json").read_text())
    heads = config["num_attention_heads"]
    # The bell curve's running total from -6 to 6 in steps of 0.0001, looked up instead of computed.
    table = np.array([0.5 * (1 + math.erf(i / 10000 / math.sqrt(2))) for i in range(-60000, 60001)], dtype=np.float32)

    def dense(x, name):
        return x @ w[name + ".weight"].T + w[name + ".bias"]

    def norm(x, name):
        x = x - x.mean(-1, keepdims=True)
        x = x / np.sqrt((x**2).mean(-1, keepdims=True) + config["layer_norm_eps"])
        return x * w[name + ".weight"] + w[name + ".bias"]

    def run(ids):
        n = len(ids)
        e = "embeddings."
        x = w[e + "word_embeddings.weight"][ids] + w[e + "position_embeddings.weight"][np.arange(2, n + 2)]
        x = norm(x + w[e + "token_type_embeddings.weight"][0], e + "LayerNorm")
        for i in range(config["num_hidden_layers"]):
            p = f"encoder.layer.{i}."
            q, k, v = (dense(x, f"{p}attention.self.{m}").reshape(n, heads, -1).transpose(1, 0, 2) for m in ("query", "key", "value"))
            s = q @ k.transpose(0, 2, 1) / math.sqrt(q.shape[-1])
            s = np.exp(s - s.max(-1, keepdims=True))
            y = ((s / s.sum(-1, keepdims=True)) @ v).transpose(1, 0, 2).reshape(n, -1)
            x = norm(x + dense(y, p + "attention.output.dense"), p + "attention.output.LayerNorm")
            h = dense(x, p + "intermediate.dense")
            h = h * table[(np.clip(h, -6, 6) * 10000 + 60000.5).astype(np.int32)]  # GELU
            x = norm(x + dense(h, p + "output.dense"), p + "output.LayerNorm")
        return x

    return run


KINDS = {"minilm": (256, load_onnx), "style": (512, load_roberta)}


def main(name: str, folder: Path) -> None:
    config = json.loads((folder / "tokenizer.json").read_text())
    config["padding"] = config["truncation"] = None
    tokenizer = Tokenizer.from_str(json.dumps(config))
    window, load = KINDS[name]
    run = load(folder)
    target = Path(__file__).parent / "data/embeddings" / f"{name}.json"
    saved = json.loads(target.read_text()) if target.exists() else {}
    out = {}
    for line in sys.stdin:
        row = json.loads(line)
        if row["key"] in saved:
            out[row["key"]] = saved[row["key"]]
            continue
        ids = tokenizer.encode(row["text"]).ids
        first, body, last = ids[0], ids[1:-1], ids[-1]
        parts = [body[i : i + window - 2] for i in range(0, len(body), window - 2)]
        vectors = []
        for part in parts:
            vector = run([first, *part, last]).mean(axis=0)
            vectors.append(vector / np.linalg.norm(vector))
        vector = np.average(vectors, axis=0, weights=[len(p) for p in parts])
        out[row["key"]] = [round(float(v), 5) for v in vector / np.linalg.norm(vector)]
    target.parent.mkdir(exist_ok=True)
    target.write_text("{\n" + ",\n".join(f'"{k}":{json.dumps(v, separators=(",", ":"))}' for k, v in out.items()) + "\n}\n")
    print(len(out), "passages", target)


main(sys.argv[1], Path(sys.argv[2]))
