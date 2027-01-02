# Style detector: Jaap or AI

Tells Jaap's writing from Claude's, passage by passage. This is the work behind the post
[Let's talk about slop](https://blog.southriverai.com/posts/lets-talk-about-slop).

A **generator** writes a text and a **detector** guesses who wrote it. There are five generators (`recipes/`), four of them in the post,
and seven detectors. "Language model" here only means the AI that a generator runs on.

Seven detectors do the same job, simplest first (`lib/models.js`). The post shows only four of them, numbered
1 to 4: counting commas, meaning embeddings, style embeddings and style embeddings plus imitations (`SHOWN` in `lib/post.js`). The numbers
below are those of all seven. They know two writers only, so for text
by anyone else the answer means nothing: the comma detector calls all of *Alice in Wonderland* AI.

## Results

Tested on topics hidden during training, in passages of about 100 words. "Average" counts both writers
equally. The range redraws the six topics at random 2,000 times.

| Detector | Jaap right (105) | Claude right (30) | Average | Range | CCC called AI (43) | Christmas called AI (13) | Imitations caught (32) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1. Counting commas | 94 | 26 | 88% | 84 to 93% | 38 | 8 | 4 |
| 2. Burrows's Delta | 78 | 24 | 77% | 71 to 86% | 38 | 11 | 20 |
| 3. Grammar and rhythm | 84 | 26 | 83% | 77 to 94% | 41 | 11 | 9 |
| 4. Runs of three characters | 100 | 20 | 81% | 69 to 92% | 25 | 7 | 6 |
| 5. Meaning embeddings (all-MiniLM-L6-v2) | 63 | 20 | 63% | 52 to 79% | 23 | 8 | 18 |
| 6. Style embeddings (StyleDistance) | 102 | 30 | 99% | 98 to 100% | 32 | 5 | 3 |
| 7. Style embeddings plus imitations | 102 | 29 | 97% | 93 to 100% | 12 | 7 | 22 |

"CCC wings are dumb" and "The speed to fly at Christmas" were written by Claude, the second one in
Jaap's voice. No detector trained on them. Against the comma detector, only detectors 6 and 7 are clearly better and
only detector 5 clearly worse. Everything is in `results.json`.

Detectors 3 to 7 are logistic regressions on different numbers. How strongly each one is held back is
chosen inside the training topics. Detector 3 is the one whose reasons can be read, so it is saved in
`model.json`.

## The imitation detector

Detector 6 knows Claude's ordinary writing only, so Claude pretending to be Jaap walks past it. Detector 7
uses the same network and also trains on `data/imitation/`: twelve texts in which Claude imitates Jaap, two on
each topic. Three choices:

- All texts on a topic are hidden while that topic is tested, the imitations included.
- It calls something AI only above a line that at most 3% of Jaap's training passages cross. Without that line
  it accused him in about one passage in six.
- It reads all quotation marks as straight ones, because those come from the editor and not the writer.

The versions of the post, the runs in `recipes/runs/` and the two posts in `data/test/` are not in its training.

Further tests, on texts it never saw. The first two rows use private texts, so only the totals are here:

| Passages called AI | Detector 6 | Detector 7 |
| --- | --- | --- |
| Imitations from the earlier match (see [`jury/`](jury/README.md)) | 7 of 94 | 29 of 94 |
| Jaap's old essays | 2 of 62 | 0 of 62 |
| "The speed to fly at Christmas", Claude imitating Jaap | 5 of 13 | 7 of 13 |
| `recipes/runs/jaap/not-clean-1` to `3`, the slop post | 0 of 21 | 12 of 21 |
| "CCC wings are dumb", ordinary Claude | 32 of 43 | 12 of 43 |

The imitations come in two kinds. With hardly any commas (`*-1.md`) it catches 15 of 17 passages on hidden topics,
and with commas and a more formal tone (`*-2.md`) 7 of 15.

So it is better at imitations, but still misses most of the ones from the match, and it is worse than detector 6
at ordinary Claude on a new subject. Six more files of imitations on other subjects made no difference, so they
are not used. Claude wrote all the imitations and knew what they were for. Other forgers were not tested.

## The versions of the post

`versions/` has the post by four generators with the same facts, from full slop to Claude pretending to be Jaap.
`{{...}}` marks the tables and chart they share. The humanizer version follows the rules of the
[STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) (MIT), applied to the plain version.
Claude knew what the detectors look for when it wrote all four.

`node build-post.mjs` puts all of them in one markdown post, each in its own `<div class="version">`.
The default one comes first and the others are hidden. `page/versions.js` adds the bar at the bottom of
the screen that flips between them and keeps the reader's place. It does that with the `{{at:...}}`
lines, which every version has in the same order. Between two of those lines a version can split, join
or add paragraphs freely.

A version with `data-admin` (`admin` in `lib/corpus.js`) only shows where Jaap is logged in, like the original of the CCC post
and the ones by the second and third imitator, which Jaap is still reading. Only those versions have rows for them in the table. They are
hidden, not secret: they are still in the page's source.

Jaap's own rewrite goes in `versions/human.md`. It then becomes the default by itself, and joins the
scores and the table at the next `evaluate.mjs` (after `embed.py`).

Every version is written whole, in one voice. To change a fact or a chapter, change it in all of them.

## Generators: writing a version again

The versions in the post were written by Claude in conversation, so they can't be made again exactly.
`recipes/` has each generator as a fixed recipe that also works on other subjects:

| Generator | Starts from | Made by |
| --- | --- | --- |
| Without instructions | notes | a language model with `plain.md` |
| Full slop | notes | a language model with `full-slop.md` |
| STE80 Humanizer | the text without instructions | a language model with `humanizer.md` and a fixed version of its rules |
| Pretending to be Jaap | notes | a language model with `jaap.md` and three of his posts |
| Pretending to be Jaap, second imitator (in the post for Jaap only) | notes | a language model with `jaap-2.md`, five of his posts and `jaap-edits.md`, three passages he rewrote |
| Pretending to be Jaap, third imitator (in the post for Jaap only) | notes | a language model with `jaap-3.md` and the same examples |

A generator never writes the same words twice, so the question is how much its scores move. One command runs
all of them in the right order, scores every text with the four detectors of the post and prints one table:

```bash
cd style-detector && npm install
export RECIPES_API_KEY=...          # a key from platform.claude.com
node recipes/run.mjs --dry-run      # shows what it would do and roughly what it costs
node recipes/run.mjs                # everything, three times
node recipes/run.mjs --runs 5 --only jaap
node recipes/run.mjs --notes my-notes.md
```

The language model gets the recipe and nothing else: no system prompt, no tools, no earlier messages. Every text is
saved in `recipes/runs/` with a `.json` that holds the language model, the settings and a fingerprint of the prompt.
Temperature and seed are not settings of this language model, and it decides itself how long it thinks. The maker can
still change what runs behind the same name.

Scoring needs Python 3. The first time, the script downloads the two embedding models (about 330 MB) into
`.cache/` and checks that they are the ones used here.

Without a computer: save the key as the repository secret `RECIPES_API_KEY` and press "Run workflow" under
Actions, [Writing recipes](https://github.com/southriverai/southriverblog/actions/workflows/recipes.yml). The
table appears on the page of the run.

First test, 1 January 2027: three runs each by Claude Opus 5.6. **This was not a clean test** (`not-clean-*` in
`recipes/runs/`), and it was made before `run.mjs` existed. The runs were
helpers inside Claude Code, so each got about 50,000 tokens of other instructions before the recipe, and nobody
outside that setup can repeat it. We can't see whether those instructions included notes on Jaap's style. If
they did, that helped the runs pretending to be Jaap and coloured the ones without instructions. The notes and
Jaap's posts in the prompt also still had typos then. Passages called AI:

| Generator | Comma detector | Meaning detector | Style detector | Commas per 100 words |
| --- | --- | --- | --- | --- |
| Without instructions | 5/6, 4/7, 3/6 | 1/6, 1/7, 1/6 | 5/6, 3/7, 4/6 | 5.3, 4.4, 4.5 |
| Pretending to be Jaap | 0/7, 0/7, 0/7 | 1/7, 1/7, 1/7 | 0/7, 0/7, 0/7 | 0, 0.2, 0 |

Scored with the detectors of that day. In this test pretending to be Jaap repeated well, and without
instructions moved by a few passages, because nothing in it fixes
the style. All six runs kept every number, link and mark. The ones as Jaap sometimes add a joke that is not
in the notes. This is one subject and one language model. `full-slop.md` and `humanizer.md` have not been run yet.

### The second imitator

The first imitator overdoes it. Jaap's posts have about 2 commas and 2.4 times "and" per hundred words and paragraphs
of 75 words; its runs had 0.1, 3.8 and 44. `jaap-2.md` asks for the real amounts, shows more of Jaap's posts and
adds passages by Claude that Jaap rewrote. It was tuned on one subject, `notes/ccc-wings-are-dumb.md`, and then
fixed. Both imitators wrote twice about three subjects not used for that, and the detectors were not changed.
Then the second wrote three times about the subject of the slop post. Passages called AI:

| Subject | Imitator | Comma | Meaning | Style | Imitation |
| --- | --- | --- | --- | --- | --- |
| three new subjects | first | 0 of 25 | 12 of 25 | 1 of 25 | **11 of 25** |
| three new subjects | second | 0 of 33 | 16 of 33 | 1 of 33 | **5 of 33** |
| the slop post | first (the three runs above) | 0 of 21 | 4 of 21 | 0 of 21 | 12 of 21 |
| the slop post | second | 0 of 17 | 2 of 17 | 0 of 17 | 11 of 17 |

On the three new subjects the second imitator is caught much less often. On the slop post it is not, and one more
round of tuning on that subject did not change it (4 of 5), so that round was dropped and readers of the
post still see the first imitator only. The second one also explains terms and adds small sums that are not in its notes.
Again **not a clean test**: helpers inside Claude Code, as above, and one language model.

### The third imitator

Jaap's posts have longer sentences and more abstract words than the second imitator, are mostly in the present tense,
and give the main point most of the room. `jaap-3.md` asks for that, and lets the generator leave out small facts.
After a first draft of the recipe one more habit of Claude turned up: words of all or nothing such as "everything",
"nothing" and "the same". The final recipe warns against them. Passages called AI, with the jury from [`jury/`](jury/README.md):

| Subject | Imitator | Style | Imitation | Jury |
| --- | --- | --- | --- | --- |
| the slop post | second, the version in the post | 0 of 6 | 4 of 6 | 6 of 6 |
| the slop post | third, first draft | 0 of 5 | 4 of 5 | 3 of 5 |
| the slop post | third, final | 0 of 5 | 0 of 5 | 2 of 5 |
| three other subjects | second | 1 of 33 | 5 of 33 | 30 of 33 |
| the same three | third, first draft | 3 of 14 | 4 of 14 | 12 of 14 |
| two new subjects | third, final | 1 of 7 | 1 of 7 | 6 of 7 |

So it is better on the slop post, which it was tuned on, and not clearly better elsewhere. This test is **weaker than the earlier ones**:
each text was written once, in the conversation that made the recipe, by a writer that knew the detectors and the
earlier scores (`recipes/runs/jaap-3/`). All rows are from before the chapter about *Alice in Wonderland* was taken out
of the post. In the shorter version in the post the style and imitation detectors each catch 1 of 5. The notes for
the two new subjects were written there too. The detectors were not changed.

## The match and the jury

The last chapter of the post used to tell of an earlier match, in which Claude tried to beat the style detector
round after round. That story, with a second match and a jury of four detectors, is in [`jury/`](jury/README.md).

## The texts

- `data/jaap/`: Jaap's six posts as of 16 March 2026, before Claude corrected anything.
- `data/spelling/`: the same posts with only the typos fixed (`spelling.py`). The detectors train and are
  tested on these, so none can learn typos as a sign of Jaap. None has a measure for typos, and they barely mattered before
  this: with the typos in, the averages were 88, 78, 86, 82, 63 and 99%.
- `data/edited/`: the same posts after all of Claude's corrections, rewritten sentences included.
- `data/claude/`: written by Claude for this experiment, one per topic. Claude had read Jaap's posts
  and knew the texts were for a detector, so these are not blind samples.
- `data/imitation/`: written by Claude as Jaap, to train detector 7. Jaap wrote none of it.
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

`page/` is the bar that flips between the versions of a post.
