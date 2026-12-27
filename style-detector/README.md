# Style detector: Jaap or AI

Tells Jaap's writing from Claude's, passage by passage. This is the work behind the post
[The slob and the slop](https://southriverblog.vercel.app/posts/the-slob-and-the-slop).

It is a small logistic regression on grammar words, punctuation and sentence rhythm. It never sees
topic words. It knows two writers only, so for text by anyone else its answer means nothing:
it calls 58% of *Alice in Wonderland* AI.

## Results

Tested on topics hidden during training, in passages of about 100 words:

| Text | Passages | Called AI |
| --- | --- | --- |
| Jaap, five articles | 60 | 1 |
| Jaap, "The desk" (fiction) | 46 | 12 |
| Claude, the same six topics | 30 | 26 |
| "CCC wings are dumb", by Claude | 43 | 40 |
| "The speed to fly at Christmas", by Claude in Jaap's voice | 13 | 9 |

Counting commas alone (more than about 4 per 100 words means AI) gets 121 of the 136 held-out
passages right. The model gets 119. All numbers are in `results.json`.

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

Needs Node and nothing else.

```bash
node evaluate.mjs   # tests, trains, writes results.json and model.json
node --test
```

`page/` is the box in the post where readers paste their own text. It runs in the browser and sends
nothing anywhere.
