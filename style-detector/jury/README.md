# The match and the jury

The work behind the post's final chapter, "Can Claude learn to be me?". Claude wrote passages in Jaap's
voice, saw its scores and rewrote what got caught, while the detector was trained again after each round.

Both sides also learned from old essays out of Jaap's own archive. Those are private, so neither the
essays nor the passages are here, and you can't repeat the numbers below. The code runs on any passages
in the format that `jury.py` describes.

The post only tells the first match, and how often the style detector alone accused Jaap after both matches
(12 of 122).

## First match

The generator is Claude imitating Jaap. The detector is number 6 of `../lib/models.js`. Before round 1 it knew Claude's ordinary texts only. From
round 2 on it trained on the imitations of all earlier rounds instead. Ten imitations a round:

| Round | Caught, first try | Caught, after rewriting |
| --- | --- | --- |
| 1 | 0 | |
| 2 | 4 | 0, after two rewrites |
| 3 | 10 | 9 |
| 4 | 7 | 7 |
| 5 | 10 | 10 |

The exam was twelve new imitations without any feedback:

| Detector | Imitations caught | Jaap wrongly called AI |
| --- | --- | --- |
| Before the match | 0 of 12 | |
| After it | 12 of 12 | 0 of 19 passages from the blog |
| After it, without the essays in training | 12 of 12 | 5 of 44 passages from the essays |

## Second match

`jury.py` averages four detectors: style embeddings, the 174 grammar numbers, runs of three characters, and
12 numbers on how predictable the words are to a small language model (`predictability.py`). Claude got two
more rounds, then a second exam. Every passage by Jaap was judged by a detector that never saw the text it
came from.

| Detector | Imitations caught | Jaap wrongly called AI |
| --- | --- | --- |
| Style embeddings alone | 12 of 12 | 12 of 122 |
| Jury | 12 of 12 | 7 of 122 |

## What this doesn't show

The jury trained on texts that still had their typos. It has no measure for typos, but one of its four detectors
measures how predictable the words are, and a typo makes a word less predictable. So typos may have helped it
recognise Jaap a little. We have not run it again without them.

There was one forger, who had read Jaap's posts and knew how the detector works. A detector that has only
seen Claude's ordinary writing still misses nearly every imitation. So the jury recognises Claude imitating
Jaap after training on it, and nothing more general than that.
