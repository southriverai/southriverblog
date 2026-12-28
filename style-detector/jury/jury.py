"""Four models that vote on whether Claude wrote a passage: the jury of the post's final chapter.

    python jury.py passages.json

Every passage is {"text", "ai", "source", "set", "style", "grammar", "predictability"}:
- source: the text it comes from. A passage is always judged by a jury that never saw its source.
- set: "train" for Jaap's own texts and Claude's plain ones, "fake" for the imitations, "exam" for the last ones.
- style: the StyleDistance embedding of ../embed.py, on text with straight quotes.
- grammar: the numbers of ../lib/features.js.
- predictability: the numbers of predictability.py.

Prints how many of Jaap's passages are wrongly called AI, and how many of the exam's fakes are caught,
for the style model alone and for the jury. The passages themselves are private. Needs numpy.
"""
import json
import re
import sys
from collections import Counter

import numpy as np

# How strongly each model is held back.
PENALTY = {"style": 0.03, "predictability": 0.1, "grammar": 0.3, "characters": 0.3}


def logistic(X, y, weight, penalty):
    """Penalised logistic regression, solved over the passages because there are fewer of them than numbers."""
    K = X @ X.T + 1
    a = np.zeros(len(y))
    for _ in range(30):
        f = K @ a
        p = 1 / (1 + np.exp(-f))
        w = np.maximum(weight * p * (1 - p), 1e-6)
        new = np.linalg.solve(K + np.diag(penalty / w), f + weight * (y - p) / w)
        done = np.abs(new - a).max() < 1e-6
        a = new
        if done:
            break
    return a


def trigrams(text):
    t = re.sub(r"\s+", " ", text.lower())
    return Counter(t[i : i + 3] for i in range(len(t) - 2))


class Model:
    def __init__(self, kind):
        self.kind = kind

    def numbers(self, passages):
        if self.kind != "characters":
            return np.array([p[self.kind] for p in passages])
        counts = [trigrams(p["text"]) for p in passages]
        return np.array([[np.sqrt(100 * c[t] / max(1, c.total())) for t in self.vocabulary] for c in counts])

    def fit(self, passages, y, weight):
        if self.kind == "characters":
            seen = Counter(t for p in passages for t in set(trigrams(p["text"])))
            self.vocabulary = [t for t, _ in seen.most_common(2000)]
        X = self.numbers(passages)
        self.mean, self.sd = X.mean(0), X.std(0) + 1e-6
        if self.kind == "style":
            self.sd = np.full_like(self.sd, self.sd.mean())
        self.X = self.scale(X)
        self.a = logistic(self.X, y, weight, PENALTY[self.kind])
        return self

    def scale(self, X):
        return (X - self.mean) / self.sd / np.sqrt(X.shape[1])

    def score(self, passages):
        return (self.scale(self.numbers(passages)) @ self.X.T + 1) @ self.a


def labels(passages):
    """Both writers count equally, however many passages they have."""
    y = np.array([float(p["ai"]) for p in passages])
    return y, np.where(y > 0, len(y) / 2 / max(1, y.sum()), len(y) / 2 / max(1, (1 - y).sum()))


class Jury:
    def __init__(self, kinds):
        self.kinds = kinds

    def fit(self, passages):
        y, weight = labels(passages)
        self.models = [Model(k).fit(passages, y, weight) for k in self.kinds]
        # Scores on sources left out in turn give every model an equal voice, and set the line for calling it AI.
        sources = sorted({p["source"] for p in passages})
        fold = dict(zip(np.random.default_rng(0).permutation(sources), np.arange(len(sources)) % 5))
        folds = np.array([fold[p["source"]] for p in passages])
        out = np.zeros((len(passages), len(self.kinds)))
        for i in range(5):
            rest = [p for p, f in zip(passages, folds) if f != i]
            left_out = [p for p, f in zip(passages, folds) if f == i]
            if left_out:
                for j, kind in enumerate(self.kinds):
                    out[folds == i, j] = Model(kind).fit(rest, *labels(rest)).score(left_out)
        self.spread = out.std(0) + 1e-9
        votes = (out / self.spread).mean(1)
        best = min(sorted(votes), key=lambda t: (votes[y > 0] <= t).mean() + (votes[y == 0] > t).mean())
        above = votes[votes > best]
        self.line = (best + (above.min() if len(above) else best)) / 2
        return self

    def score(self, passages):
        return np.mean([m.score(passages) / s for m, s in zip(self.models, self.spread)], 0) - self.line


def main(path):
    passages = json.load(open(path))
    known = [p for p in passages if p["set"] != "exam"]
    exam = [p for p in passages if p["set"] == "exam"]
    own = sorted({p["source"] for p in known if not p["ai"]})
    result = {}
    for name, kinds in (("style alone", ["style"]), ("jury", list(PENALTY))):
        caught = int((Jury(kinds).fit(known).score(exam) > 0).sum())
        wrong = 0
        for source in own:
            jury = Jury(kinds).fit([p for p in known if p["source"] != source])
            wrong += int((jury.score([p for p in known if p["source"] == source]) > 0).sum())
        result[name] = {
            "fakes caught": caught, "fakes": len(exam),
            "Jaap called AI": wrong, "Jaap's passages": sum(not p["ai"] for p in known),
        }
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main(sys.argv[1])
