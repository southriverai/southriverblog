# The slob and the slop

Some of the posts on this blog were written by me and some by an AI. My own posts came with typos, sentences that run on for half a paragraph and at least one plastic back that should have been a bag. The AI posts had none of that. So there is a slob on this blog and there is slop on this blog and I wanted a machine that can tell the two apart.

I asked Claude, the AI in question, to build a detector for its own writing. That is a bit like asking the fox to design the lock on the henhouse but it did come back with something that works.

## How to catch a robot

The recipe is simple. Take six posts I wrote myself as they were before any AI was allowed to touch them. Let Claude write its own version of the same six topics. Cut everything into passages of about a hundred words and ask a model who wrote which. A model is always tested on a topic it has never seen by either of us. Otherwise it just learns that the word thermal means Jaap.

There is more than one way to do this so we lined up six of them from very stupid to very clever:

1. **Counting commas.** Too many and it was the robot.
2. **Burrows's Delta.** The classic from 2002 that scholars use to find out who really wrote some old play. It compares how often you use the 150 most common words.
3. **Grammar and rhythm.** A small trained model with 174 measurements of things like *the* and *some*, punctuation and the length of your sentences.
4. **Runs of three characters.** Chop the text into tiny pieces of three characters and train on the 2000 most common ones.
5. **Meaning embeddings.** A neural network that turns every passage into 384 numbers that describe what it is about.
6. **Style embeddings.** A similar network called StyleDistance that was trained to ignore what you say and only look at how you say it.

## Who won?

| Model | Jaap's passages right | Claude's passages right | Average |
| :---- | :---- | :---- | :---- |
| 1. Counting commas | 95 of 106 | 26 of 30 | 88% |
| 2. Burrows's Delta | 80 of 106 | 24 of 30 | 78% |
| 3. Grammar and rhythm | 87 of 106 | 27 of 30 | 86% |
| 4. Runs of three characters | 99 of 106 | 21 of 30 | 82% |
| 5. Meaning embeddings | 66 of 106 | 19 of 30 | 63% |
| 6. Style embeddings | 103 of 106 | 30 of 30 | **99%** |

The network that knows what everything means is barely better than a coin. If you think about it that makes sense. We both wrote about the same six things so the meaning is exactly the part that does not give us away. What I find more painful for the field of machine learning is that counting commas beats four out of the five more advanced methods.

<figure class="bars" role="img" aria-label="Commas per 100 words. Jaap, six posts 2.1, Claude imitating Jaap 4.4, Claude, the same six topics 5.7, CCC wings are dumb 6.0.">
<style>.bars{margin:28px 0;font:15px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}.bars figcaption{font-weight:600;margin-bottom:12px}.bars div{display:grid;grid-template-columns:minmax(0,210px) minmax(0,1fr);gap:4px 14px;align-items:center;margin-bottom:10px}.bars span{display:flex;align-items:center;gap:8px}.bars i{height:18px;border-radius:0 4px 4px 0;background:#f47230}.bars .me i{background:#257de0}@media(max-width:560px){.bars div{grid-template-columns:minmax(0,1fr)}}</style>
<figcaption>Commas per 100 words</figcaption>
<div class="me">Jaap, six posts<span><i style="width:29.9%"></i>2.1</span></div>
<div>Claude imitating Jaap<span><i style="width:62.8%"></i>4.4</span></div>
<div>Claude, the same six topics<span><i style="width:82.0%"></i>5.7</span></div>
<div>CCC wings are dumb<span><i style="width:86.1%"></i>6.0</span></div>
</figure>

I use about two of them per hundred words and Claude uses almost six. It especially likes to put one right before *and* or *or* which it does ten times as often as I do.

Only the style network does better. It gets 133 out of 136 passages right. Now let's be honest, six topics is not a lot of data but if I redraw the topics at random the style network keeps its lead.

## Out of the lab

[CCC wings are dumb](/posts/ccc-wings-are-dumb) was written by Claude and none of the models trained on it. The style network catches 33 of its 43 passages and the comma counter 38. Then there is [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas) which Claude wrote while trying to sound like me. There the style network catches only 5 out of 13 while the grammar model still gets 11. So the best model in the lab is also the easiest one to fool with a fake mustache.

You can also download a disguise. At some point the CCC post was rewritten with the rules of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) that should make a text read less like AI. The style network caught 35 out of 43 passages before the rewrite and 36 out of 45 after it. Great success!

## Six versions of this post

A small confession. This post was also written by Claude. Six times actually, with the same facts but a different setting every time. This is how many passages of each version the models call AI:

| Version | Commas | Delta | Grammar | Characters | Meaning | Style |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| Slop turned up to the maximum | 6/6 | 3/6 | 6/6 | 5/6 | 2/6 | 6/6 |
| Claude without instructions | 6/6 | 4/6 | 6/6 | 5/6 | 1/6 | 6/6 |
| Claude after the STE80 Humanizer | 1/5 | 4/5 | 4/5 | 3/5 | 0/5 | 5/5 |
| Claude with the commas taken out | 0/6 | 4/6 | 3/6 | 4/6 | 1/6 | 4/6 |
| Claude pretending to be Jaap | 0/7 | 4/7 | 1/7 | 1/7 | 1/7 | 0/7 |
| The same with typos | 0/7 | 4/7 | 0/7 | 0/7 | 1/7 | 0/7 |

The humanizer fools the comma counter but the style network still catches all of it. Taking out the commas helps a little more. What really works is pretending to be me. To be fair Claude was cheating a bit because by then it knew exactly what the models were looking for.

## Alice in Wonderland was written by a robot

Before you run off to accuse your colleagues there is a catch. These models know exactly two writers and will always pick one of us. I gave them the opening chapters of *Alice in Wonderland* and the comma counter says every single passage was written by AI. Lewis Carroll died in 1898 so he has a decent alibi. He just liked commas.

That is something to keep in mind for every AI detector and not only for these. It never detects AI. It detects a style and somewhere there is always some poor human who writes like that.

This is also not the cleanest experiment in the world. The Claude texts used for training were written by the same Claude that built the detector and it had read my posts by then. The code, all the texts and the results are [in the repository of this blog](https://github.com/southriverai/southriverblog/tree/main/style-detector).

## Try it yourself

Paste something below and model 3 will judge it. It runs in your own browser and the text does not go anywhere. Blue sounds like Jaap and orange sounds like the machine. When the score is too close to call it says so.

<div id="style-detector"><p><em>The box to paste your text in appears here on the blog.</em></p></div>
<link rel="stylesheet" href="/style-detector/tool.css">
<script type="module" src="/style-detector/tool.js"></script>
