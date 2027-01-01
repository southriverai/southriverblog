# Style detector: Jaap or AI

Tells Jaap's writing from Claude's, passage by passage. This is the work behind the post
[Let's talk about slop](https://blog.southriverai.com/posts/lets-talk-about-slop).

Six models do the same job, simplest first (`lib/models.js`). The post shows only three of them, numbered
1 to 3: counting commas, meaning embeddings and style embeddings (`SHOWN` in `lib/post.js`). The numbers
below are those of all six. They know two writers only, so for text
by anyone else the answer means nothing: the comma counter calls all of *Alice in Wonderland* AI.

## Results

Tested on topics hidden during training, in passages of about 100 words. "Average" counts both writers
equally. The range redraws the six topics at random 2,000 times.

| Model | Jaap right (106) | Claude right (30) | Average | Range | CCC called AI (43) | Christmas called AI (13) |
| --- | --- | --- | --- | --- | --- | --- |
| 1. Counting commas | 95 | 26 | 88% | 84 to 93% | 38 | 8 |
| 2. Burrows's Delta | 80 | 24 | 78% | 71 to 86% | 38 | 11 |
| 3. Grammar and rhythm | 87 | 27 | 86% | 79 to 96% | 41 | 11 |
| 4. Runs of three characters | 99 | 21 | 82% | 69 to 93% | 23 | 7 |
| 5. Meaning embeddings (all-MiniLM-L6-v2) | 66 | 19 | 63% | 53 to 77% | 24 | 8 |
| 6. Style embeddings (StyleDistance) | 103 | 30 | 99% | 98 to 100% | 33 | 5 |

"CCC wings are dumb" and "The speed to fly at Christmas" were written by Claude, the second one in
Jaap's voice. No model trained on them. Against the comma counter, only model 6 is clearly better and
only model 5 clearly worse. Everything is in `results.json`.

Models 3 to 6 are logistic regressions on different numbers. How strongly each one is held back is
chosen inside the training topics. Model 3 is the one in the box in the post, because it runs in a
browser and can say why.

## The versions of the post

`versions/` has the post in six settings with the same facts, from full slop to Jaap with typos.
`{{...}}` marks the tables and chart they share. The humanizer version follows the rules of the
[STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) (MIT), applied to the plain version.
Claude knew what the models look for when it wrote all six.

`node build-post.mjs` puts all of them in one markdown post, each in its own `<div class="version">`.
The default one comes first and the others are hidden. `page/versions.js` adds the bar at the bottom of
the screen that flips between them and keeps the reader's place. It does that with the `{{at:...}}`
lines, which every version has in the same order. Between two of those lines a version can split, join
or add paragraphs freely.

A version with `data-admin` only shows where Jaap is logged in, like the original of the CCC post. It is
hidden, not secret: it is still in the page's source.

Jaap's own rewrite goes in `versions/human.md`. It then becomes the default by itself, and joins the
scores and the table at the next `evaluate.mjs` (after `embed.py`).

Every version is written whole, in one voice. To change a fact or a chapter, change it in all of them.

## Recipes: writing a version again

The versions in the post were written by Claude in conversation, so they can't be made again exactly.
`recipes/` has each way of writing as a fixed recipe that also works on other subjects:

| Way of writing | Starts from | Made by |
| --- | --- | --- |
| Without instructions | notes | a model with `plain.md` |
| Full slop | notes | a model with `full-slop.md` |
| STE80 Humanizer | the text without instructions | a model with `humanizer.md` and a fixed version of its rules |
| Commas taken out | the text without instructions | `code.mjs`, no AI |
| Pretending to be Jaap | notes | a model with `jaap.md` and three of his posts |
| With typos | the text pretending to be Jaap | `code.mjs`, no AI |

`code.mjs` gives the same text every time. A model never writes the same words twice, so there the question
is how much the scores move. `prompt.mjs` prints the complete prompt. Give it to a model with an empty
conversation, save the answer as `recipes/runs/<recipe>/<run>.md` with the model's name in the file name,
run `embed.py`, and `node recipes/repeat.mjs` shows the scores of all runs next to each other.

First test, 1 January 2027: three runs each by Claude Opus 5.6, in new conversations, from the same notes.
Passages called AI:

| Recipe | Commas | Meaning | Style | Commas per 100 words |
| --- | --- | --- | --- | --- |
| Without instructions | 5/6, 4/7, 3/6 | 1/6, 1/7, 1/6 | 5/6, 3/7, 4/6 | 5.3, 4.4, 4.5 |
| Pretending to be Jaap | 0/7, 0/7, 0/7 | 1/7, 1/7, 1/7 | 0/7, 0/7, 0/7 | 0, 0.2, 0 |

Pretending to be Jaap repeats well. Without instructions moves by a few passages, because nothing in it fixes
the style. All six runs kept every number, link and mark. The ones as Jaap sometimes add a joke that is not
in the notes. This is one subject and one model. `full-slop.md` and `humanizer.md` have not been run yet.

## The match and the jury

In the last chapter Claude tries to beat the detector, and the detector becomes a jury of four models. The
code and the scores are in [`jury/`](jury/README.md).

## The texts

- `data/jaap/`: his six posts as of 16 March 2026, before Claude corrected anything.
- `data/edited/`: the same posts after Claude's corrections. The scores barely change.
- `data/claude/`: written by Claude for this experiment, one per topic. Claude had read Jaap's posts
  and knew the texts were for a detector, so these are not blind samples.
- `data/test/`: AI posts written before the detector existed, and never trained on.
  "The speed to fly at Christmas" is the first draft, when it was still called "in 2027".
- `data/rewrite/`: the CCC post before and after Claude rewrote it to read less like AI.
- `data/others/`: public domain openings of three novels, from Project Gutenberg through NLTK.

Whether Jaap had AI help with the six posts isn't recorded. The detector assumes he didn't.

## Run it

Needs only Node. The embeddings are saved in `data/embeddings/`; after a change to any text, run
`embed.py` again (it says how).

```bash
node evaluate.mjs     # tests, trains, writes results.json and model.json
node build-post.mjs   # writes the post with the new numbers
node --test
```

`page/` is the box in the post where readers paste their own text. It runs in the browser and sends
nothing anywhere.
