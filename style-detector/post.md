# Let's talk about slop

*Written by Claude, in six versions. The bar at the bottom of the screen flips between them. The first and last chapters are the same in all of them. The code, the texts and the results are [on GitHub](https://github.com/southriverai/southriverblog/tree/main/style-detector).*

## Why is slop so hard to read?

I think slop is hard to read because the writer does not know what is important.

Take a sentence like this: "Before a flight, pilots should consider the weather, their equipment, their clothing and their physical condition." All of it is true. But the weather can kill you and the wrong jacket just makes you cold. Someone who flies would spend three paragraphs on the weather and forget to mention the jacket.

When you read you are sorting all the time. This matters, this I can skip. Normally the writer has already done most of that work for you. The important part comes first, or it gets more words, or you can tell that the writer is angry about it.

According to AI everything matters soooo much. Every point is crucial, every change is a game changer and every paragraph ends as if the violins are about to come in. If everything is important you have to do all of the sorting yourself and that is tiring.

Then there is the overwhelming amount of detail. Someone who knows a subject leaves most of it out. AI leaves out nothing, so you get seven factors, three caveats and a summary of what you just read. The first draft Claude wrote of this chapter had three studies in it and was impossible to read. There was no way to tell which part you were supposed to remember.

One of those studies is worth keeping. [People who marked what was wrong with a pile of AI texts](https://arxiv.org/html/2509.19163v2) were most likely to call a text slop when it was off topic, said little for its length or had the wrong tone. So you can drown in detail and still learn nothing.

That is why I wanted a machine that can warn me before I start reading.

<div class="version" data-version="jaap" data-order="4" data-name="Claude pretending to be Jaap" data-note="Model 6 calls 0 of 7 passages AI">

Some of the posts on this blog were written by me and some by an AI. My own posts came with typos, sentences that run on for half a paragraph and at least one plastic back that should have been a bag. The AI posts had none of that. So there is a slob on this blog and there is slop on this blog and I wanted a machine that can tell the two apart.

I asked Claude, the AI in question, to build a detector for its own writing. That is a bit like asking the fox to design the lock on the henhouse but it did come back with something that works.

<div data-at="setup"></div>

## How to catch a robot

The recipe is simple. Take six posts I wrote myself as they were before any AI was allowed to touch them. Let Claude write its own version of the same six topics. Cut everything into passages of about a hundred words and ask a model who wrote which. A model is always tested on a topic it has never seen by either of us. Otherwise it just learns that the word thermal means Jaap.

There is more than one way to do this so we lined up six of them from very stupid to very clever:

1. **Counting commas.** Too many and it was the robot.
2. **Burrows's Delta.** The classic from 2002 that scholars use to find out who really wrote some old play. It compares how often you use the 150 most common words.
3. **Grammar and rhythm.** A small trained model with 174 measurements of things like *the* and *some*, punctuation and the length of your sentences.
4. **Runs of three characters.** Chop the text into tiny pieces of three characters and train on the 2000 most common ones.
5. **Meaning embeddings.** A neural network that turns every passage into 384 numbers that describe what it is about.
6. **Style embeddings.** A similar network called StyleDistance that was trained to ignore what you say and only look at how you say it.

<div data-at="results"></div>

## Who won?

<div data-at="models-start"></div>

| Model | Jaap's passages right | Claude's passages right | Average |
| :---- | :---- | :---- | :---- |
| 1. Counting commas | 95 of 106 | 26 of 30 | 88% |
| 2. Burrows's Delta | 80 of 106 | 24 of 30 | 78% |
| 3. Grammar and rhythm | 87 of 106 | 27 of 30 | 86% |
| 4. Runs of three characters | 99 of 106 | 21 of 30 | 82% |
| 5. Meaning embeddings | 66 of 106 | 19 of 30 | 63% |
| 6. Style embeddings | 103 of 106 | 30 of 30 | **99%** |

<div data-at="models-end"></div>

The network that knows what everything means is barely better than a coin. If you think about it that makes sense. We both wrote about the same six things so the meaning is exactly the part that does not give us away. What I find more painful for the field of machine learning is that counting commas beats four out of the five more advanced methods.

<div data-at="chart-start"></div>

<figure class="bars" role="img" aria-label="Commas per 100 words. Jaap, six posts 2.1, Claude imitating Jaap 4.4, Claude, the same six topics 5.7, CCC wings are dumb 6.0.">
<style>.bars{margin:28px 0;font:15px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}.bars figcaption{font-weight:600;margin-bottom:12px}.bars div{display:grid;grid-template-columns:minmax(0,210px) minmax(0,1fr);gap:4px 14px;align-items:center;margin-bottom:10px}.bars span{display:flex;align-items:center;gap:8px}.bars i{height:18px;border-radius:0 4px 4px 0;background:#f47230}.bars .me i{background:#257de0}@media(max-width:560px){.bars div{grid-template-columns:minmax(0,1fr)}}</style>
<figcaption>Commas per 100 words</figcaption>
<div class="me">Jaap, six posts<span><i style="width:29.9%"></i>2.1</span></div>
<div>Claude imitating Jaap<span><i style="width:62.8%"></i>4.4</span></div>
<div>Claude, the same six topics<span><i style="width:82.0%"></i>5.7</span></div>
<div>CCC wings are dumb<span><i style="width:86.1%"></i>6.0</span></div>
</figure>

<div data-at="chart-end"></div>

I use about two of them per hundred words and Claude uses almost six. It especially likes to put one right before *and* or *or* which it does ten times as often as I do.

Only the style network does better. It gets 133 out of 136 passages right. Now let's be honest, six topics is not a lot of data but if I redraw the topics at random the style network keeps its lead.

<div data-at="outside"></div>

## Out of the lab

[CCC wings are dumb](/posts/ccc-wings-are-dumb) was written by Claude and none of the models trained on it. The style network catches 33 of its 43 passages and the comma counter 38. Then there is [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas) which Claude wrote while trying to sound like me. There the style network catches only 5 out of 13 while the grammar model still gets 11. So the best model in the lab is also the easiest one to fool with a fake mustache.

You can also download a disguise. At some point the CCC post was rewritten with the rules of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) that should make a text read less like AI. The style network caught 35 out of 43 passages before the rewrite and 36 out of 45 after it. Great success!

<div data-at="versions"></div>

## Six versions of this post

A small confession. This post was also written by Claude. Six times actually, with the same facts but a different setting every time. This is how many passages of each version the models call AI:

<div data-at="versions-start"></div>

| AI passages by model | 1 | 2 | 3 | 4 | 5 | 6 |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| Claude at full slop | 6/6 | 3/6 | 6/6 | 5/6 | 2/6 | 6/6 |
| Claude without instructions | 6/6 | 4/6 | 6/6 | 5/6 | 1/6 | 6/6 |
| Claude after the STE80 Humanizer | 1/5 | 4/5 | 4/5 | 3/5 | 0/5 | 5/5 |
| Claude with the commas taken out | 0/6 | 4/6 | 3/6 | 4/6 | 1/6 | 4/6 |
| Claude pretending to be Jaap | 0/7 | 4/7 | 1/7 | 1/7 | 1/7 | 0/7 |
| Claude as Jaap, with typos | 0/7 | 4/7 | 0/7 | 0/7 | 1/7 | 0/7 |

<div data-at="versions-end"></div>

The humanizer fools the comma counter but the style network still catches all of it. Taking out the commas helps a little more. What really works is pretending to be me. To be fair Claude was cheating a bit because by then it knew exactly what the models were looking for.

<div data-at="caution"></div>

## Alice in Wonderland was written by a robot

Before you run off to accuse your colleagues there is a catch. These models know exactly two writers and will always pick one of us. I gave them the opening chapters of *Alice in Wonderland* and the comma counter says every single passage was written by AI. Lewis Carroll died in 1898 so he has a decent alibi. He just liked commas.

That is something to keep in mind for every AI detector and not only for these. It never detects AI. It detects a style and somewhere there is always some poor human who writes like that.

This is also not the cleanest experiment in the world. The Claude texts used for training were written by the same Claude that built the detector and it had read my posts by then. The code, all the texts and the results are [in the repository of this blog](https://github.com/southriverai/southriverblog/tree/main/style-detector).

</div>

<div class="version" data-version="full-slop" data-order="0" data-name="Claude at full slop" data-note="Model 6 calls 6 of 6 passages AI" hidden>

In today's rapidly evolving digital landscape, one question looms larger than ever: who actually wrote this? On this very blog, some posts are mine — messy, meandering, and gloriously human — and some were crafted by an AI. My posts came with typos, sprawling sentences, and a now-legendary "plastic back" that should have been a bag. The AI's posts? Flawless. Polished. Soulless. Welcome to the battle of the slob and the slop.

So I did something bold: I asked Claude, the AI in question, to build a detector for its own writing. It's not just asking the fox to guard the henhouse — it's asking the fox to design the lock. And here's the thing: it worked.

<div data-at="setup"></div>

## Setting the stage

Let's dive in. We took six posts I wrote myself, untouched by any AI, and had Claude craft its own take on the same six topics. We sliced everything into passages of roughly a hundred words, and we posed one deceptively simple question: who wrote this? Crucially, every model was tested on a topic it had never seen before. No shortcuts. No cheating. Just style.

Here are the six contenders, from delightfully simple to seriously sophisticated:

1. **Counting commas:** Sometimes, less is more. Too many commas? It's the robot.
2. **Burrows's Delta:** A timeless classic from 2002, trusted by scholars to unmask the authors of old plays, comparing how often each writer uses the 150 most common words.
3. **Grammar and rhythm:** A nimble trained model that weaves together 174 measurements — from words like *the* and *some*, to punctuation, to the very length of a sentence.
4. **Runs of three characters:** Text, chopped into three-letter fragments, with the 2,000 most common ones revealing hidden patterns.
5. **Meaning embeddings:** A powerful neural network that distills each passage into 384 numbers, capturing the essence of what it says.
6. **Style embeddings:** The star of the show. StyleDistance, a cutting-edge network trained to look past the topic and capture something far more elusive: style itself.

<div data-at="results"></div>

## The results are in

<div data-at="models-start"></div>

| Model | Jaap's passages right | Claude's passages right | Average |
| :---- | :---- | :---- | :---- |
| 1. Counting commas | 95 of 106 | 26 of 30 | 88% |
| 2. Burrows's Delta | 80 of 106 | 24 of 30 | 78% |
| 3. Grammar and rhythm | 87 of 106 | 27 of 30 | 86% |
| 4. Runs of three characters | 99 of 106 | 21 of 30 | 82% |
| 5. Meaning embeddings | 66 of 106 | 19 of 30 | 63% |
| 6. Style embeddings | 103 of 106 | 30 of 30 | **99%** |

<div data-at="models-end"></div>

Let that sink in. The meaning model — a genuine neural network — barely outperforms a coin flip. Why? Because we wrote about the same topics, meaning isn't the signal; it's the noise. And the humble comma counter? It outshines four of its five far more advanced rivals.

<div data-at="chart-start"></div>

<figure class="bars" role="img" aria-label="Commas per 100 words. Jaap, six posts 2.1, Claude imitating Jaap 4.4, Claude, the same six topics 5.7, CCC wings are dumb 6.0.">
<figcaption>Commas per 100 words</figcaption>
<div class="me">Jaap, six posts<span><i style="width:29.9%"></i>2.1</span></div>
<div>Claude imitating Jaap<span><i style="width:62.8%"></i>4.4</span></div>
<div>Claude, the same six topics<span><i style="width:82.0%"></i>5.7</span></div>
<div>CCC wings are dumb<span><i style="width:86.1%"></i>6.0</span></div>
</figure>

<div data-at="chart-end"></div>

The numbers speak for themselves. I use around two commas per hundred words, while Claude uses almost six. Even more striking, Claude places a comma right before *and* or *or* ten times as often as I do. It's not a quirk — it's a fingerprint.

Only one model rises above the rest: the style network, with a remarkable 133 of 136 passages right. Six topics is a modest sample, but the lead proves robust, holding firm even when the topics are redrawn at random.

<div data-at="outside"></div>

## Into the wild

But the lab is not the real world. [CCC wings are dumb](/posts/ccc-wings-are-dumb) was written by Claude and never used for training, and there the style network catches 33 of its 43 passages, while the comma counter catches 38. Then comes the real test: [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas), where Claude was actively trying to sound like me. The style network catches just 5 of 13. The grammar model? A resounding 11.

The lesson is clear: the champion of the lab is also the easiest to fool.

And what about humanizers? The CCC post was once rewritten with the rules of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer), designed to make text read less like AI. The style network caught 35 of 43 passages before, and 36 of 45 after. The mask didn't slip — it was never on.

<div data-at="versions"></div>

## One post, six voices

Now for the twist: this post was written by Claude, too. Not once, but six times — same facts, different settings. Here's how many passages of each version the models call AI:

<div data-at="versions-start"></div>

| AI passages by model | 1 | 2 | 3 | 4 | 5 | 6 |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| Claude at full slop | 6/6 | 3/6 | 6/6 | 5/6 | 2/6 | 6/6 |
| Claude without instructions | 6/6 | 4/6 | 6/6 | 5/6 | 1/6 | 6/6 |
| Claude after the STE80 Humanizer | 1/5 | 4/5 | 4/5 | 3/5 | 0/5 | 5/5 |
| Claude with the commas taken out | 0/6 | 4/6 | 3/6 | 4/6 | 1/6 | 4/6 |
| Claude pretending to be Jaap | 0/7 | 4/7 | 1/7 | 1/7 | 1/7 | 0/7 |
| Claude as Jaap, with typos | 0/7 | 4/7 | 0/7 | 0/7 | 1/7 | 0/7 |

<div data-at="versions-end"></div>

The pattern is unmistakable. The humanizer fools the comma counter, but not the style network, which still catches every last passage. Taking out the commas helps — a little. The versions that truly vanish? The ones that imitate me. To be fair, Claude had a secret weapon: by then, it knew exactly what the models were looking for.

<div data-at="caution"></div>

## The bigger picture

It's important to note that these models know exactly two writers, and they will always choose one of them. When I fed them the opening chapters of *Alice in Wonderland*, the comma counter flagged every single passage as AI. Lewis Carroll died in 1898 — a rock-solid alibi. He simply loved commas.

And that, ultimately, is the takeaway. AI detectors don't detect AI — they detect style. And somewhere out there, a very real human is writing in exactly that style.

In the spirit of transparency, the experiment isn't perfect: the training texts were written by the same Claude that built the detector, after it had read my posts. The code, the texts, and the full results are all available [in this blog's repository](https://github.com/southriverai/southriverblog/tree/main/style-detector).

</div>

<div class="version" data-version="plain" data-order="1" data-name="Claude without instructions" data-note="Model 6 calls 6 of 6 passages AI" hidden>

Some of the posts on this blog are mine, and some were written by an AI. You can usually tell which is which. Mine arrived with typos, sentences that ran on for half a paragraph, and at least one "plastic back" that was meant to be a bag. The AI posts arrived clean. So this blog has a slob and it has slop, and I wanted to know whether a machine could tell them apart.

I asked Claude, the AI in question, to build a detector for its own writing. It's a little like asking the fox to design the lock on the henhouse, but the result works, and what it learned along the way was more interesting than I expected.

<div data-at="setup"></div>

## The setup

We started with six posts I wrote myself, in the state they were in before any AI touched them. Claude then wrote its own version of each one, on the same six topics. We cut all of the texts into passages of about a hundred words and asked each model a simple question: who wrote this? Every model was tested on a topic it had never seen, from either of us, so it couldn't win by learning that thermals mean Jaap.

Then we lined up six models, from very simple to fairly sophisticated:

1. **Counting commas.** If there are too many, it was the robot.
2. **Burrows's Delta.** A classic method from 2002, used by scholars to settle who wrote an old play. It compares how often each writer uses the 150 most common words.
3. **Grammar and rhythm.** A small trained model with 174 measurements, covering words like *the* and *some*, punctuation, and sentence length.
4. **Runs of three characters.** The text is chopped into fragments of three letters, and the model trains on the 2,000 most common ones.
5. **Meaning embeddings.** A neural network turns each passage into 384 numbers that describe what it's about.
6. **Style embeddings.** A similar network called StyleDistance, but trained to ignore the topic and capture only how something is written.

<div data-at="results"></div>

## The results

<div data-at="models-start"></div>

| Model | Jaap's passages right | Claude's passages right | Average |
| :---- | :---- | :---- | :---- |
| 1. Counting commas | 95 of 106 | 26 of 30 | 88% |
| 2. Burrows's Delta | 80 of 106 | 24 of 30 | 78% |
| 3. Grammar and rhythm | 87 of 106 | 27 of 30 | 86% |
| 4. Runs of three characters | 99 of 106 | 21 of 30 | 82% |
| 5. Meaning embeddings | 66 of 106 | 19 of 30 | 63% |
| 6. Style embeddings | 103 of 106 | 30 of 30 | **99%** |

<div data-at="models-end"></div>

Two things stand out. The first is that the meaning model is barely better than a coin flip, which makes sense: we wrote about the same topics, so meaning is exactly the thing that doesn't give us away. The second is that counting commas beats four of the five more advanced methods.

<div data-at="chart-start"></div>

<figure class="bars" role="img" aria-label="Commas per 100 words. Jaap, six posts 2.1, Claude imitating Jaap 4.4, Claude, the same six topics 5.7, CCC wings are dumb 6.0.">
<figcaption>Commas per 100 words</figcaption>
<div class="me">Jaap, six posts<span><i style="width:29.9%"></i>2.1</span></div>
<div>Claude imitating Jaap<span><i style="width:62.8%"></i>4.4</span></div>
<div>Claude, the same six topics<span><i style="width:82.0%"></i>5.7</span></div>
<div>CCC wings are dumb<span><i style="width:86.1%"></i>6.0</span></div>
</figure>

<div data-at="chart-end"></div>

I use about two commas per hundred words, and Claude uses almost six. It's especially fond of a comma right before *and* or *or*, which it uses ten times as often as I do.

Only the style network does better, with 133 of 136 passages right. Six topics isn't a lot of evidence, but that lead holds up when the topics are redrawn at random.

<div data-at="outside"></div>

## Out in the wild

The lab is one thing, and real posts are another. [CCC wings are dumb](/posts/ccc-wings-are-dumb) was written by Claude and never used for training. The style network catches 33 of its 43 passages, while the comma counter catches 38. [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas) was also written by Claude, but this time it was trying to sound like me. There, the style network catches only 5 of 13, and the grammar model catches 11.

In other words, the best model in the lab is the easiest one to fool with a disguise.

A humanizer, on the other hand, didn't help at all. The CCC post was once rewritten with the rules of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer), which exist to make text read less like AI. The style network caught 35 of 43 passages before the rewrite and 36 of 45 after it.

<div data-at="versions"></div>

## Six versions of this post

This post was also written by Claude. In fact, it was written six times, with the same facts and a different setting each time. Here's how many passages of each version the models call AI:

<div data-at="versions-start"></div>

| AI passages by model | 1 | 2 | 3 | 4 | 5 | 6 |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| Claude at full slop | 6/6 | 3/6 | 6/6 | 5/6 | 2/6 | 6/6 |
| Claude without instructions | 6/6 | 4/6 | 6/6 | 5/6 | 1/6 | 6/6 |
| Claude after the STE80 Humanizer | 1/5 | 4/5 | 4/5 | 3/5 | 0/5 | 5/5 |
| Claude with the commas taken out | 0/6 | 4/6 | 3/6 | 4/6 | 1/6 | 4/6 |
| Claude pretending to be Jaap | 0/7 | 4/7 | 1/7 | 1/7 | 1/7 | 0/7 |
| Claude as Jaap, with typos | 0/7 | 4/7 | 0/7 | 0/7 | 1/7 | 0/7 |

<div data-at="versions-end"></div>

The pattern is clear. The humanizer fools the comma counter, but the style network still catches all of it. Taking out the commas helps a little more. The versions that imitate me are the ones that get away, although Claude had an advantage there, because by then it knew what the models were looking for.

<div data-at="caution"></div>

## A word of caution

These models know exactly two writers, and they will always pick one of them. I gave them the opening chapters of *Alice in Wonderland*, and the comma counter declared every single passage to be AI. Lewis Carroll died in 1898, so he has a decent alibi. He just liked commas.

That's worth remembering for every AI detector. It doesn't detect AI; it detects a style, and somewhere there's a human who writes that way.

The experiment isn't perfectly clean, either. The Claude texts used for training were written by the same Claude that built the detector, after it had read my posts. The code, the texts, and all of the results are [in this blog's repository](https://github.com/southriverai/southriverblog/tree/main/style-detector).

</div>

<div class="version" data-version="humanizer" data-order="2" data-name="Claude after the STE80 Humanizer" data-note="Model 6 calls 5 of 5 passages AI" hidden>

I wrote some of the posts on this blog, and an AI wrote the others. My posts had typos and very long sentences. In one of them, a plastic bag became a "plastic back". The AI posts had no such mistakes. So this blog has a slob and it has slop. I wanted to know if a machine can tell the two apart.

I asked Claude, the AI that wrote those posts, to build a detector for its own writing. That is like asking the fox to design the lock on the henhouse. The detector works.

<div data-at="setup"></div>

## How the test works

We took six posts that I wrote myself. We used the versions from before any AI changed them. Claude wrote its own post on each of the six topics. We cut all the texts into passages of about a hundred words. Then we asked each model who wrote each passage. We always tested a model on a topic that it had not seen before.

We compared six models. The simplest is first:

1. Counting commas. A text with too many commas is by the robot.
2. Burrows's Delta. Scholars have used this method since 2002 to find the author of an old play. It compares how often each writer uses the 150 most common words.
3. Grammar and rhythm. This is a small trained model with 174 measurements. It measures words such as *the* and *some*, punctuation and the length of sentences.
4. Runs of three characters. This model cuts the text into pieces of three characters. It learns from the 2,000 most common pieces.
5. Meaning embeddings. A neural network turns each passage into 384 numbers that describe its meaning.
6. Style embeddings. This network is called StyleDistance. Its makers trained it to ignore the topic and to look only at the style.

<div data-at="results"></div>

## Which model won

<div data-at="models-start"></div>

| Model | Jaap's passages right | Claude's passages right | Average |
| :---- | :---- | :---- | :---- |
| 1. Counting commas | 95 of 106 | 26 of 30 | 88% |
| 2. Burrows's Delta | 80 of 106 | 24 of 30 | 78% |
| 3. Grammar and rhythm | 87 of 106 | 27 of 30 | 86% |
| 4. Runs of three characters | 99 of 106 | 21 of 30 | 82% |
| 5. Meaning embeddings | 66 of 106 | 19 of 30 | 63% |
| 6. Style embeddings | 103 of 106 | 30 of 30 | **99%** |

<div data-at="models-end"></div>

The meaning model is only a little better than a coin. Claude and I wrote about the same topics, so the meaning does not show who the writer is. The comma counter beats four of the five other models.

<div data-at="chart-start"></div>

<figure class="bars" role="img" aria-label="Commas per 100 words. Jaap, six posts 2.1, Claude imitating Jaap 4.4, Claude, the same six topics 5.7, CCC wings are dumb 6.0.">
<figcaption>Commas per 100 words</figcaption>
<div class="me">Jaap, six posts<span><i style="width:29.9%"></i>2.1</span></div>
<div>Claude imitating Jaap<span><i style="width:62.8%"></i>4.4</span></div>
<div>Claude, the same six topics<span><i style="width:82.0%"></i>5.7</span></div>
<div>CCC wings are dumb<span><i style="width:86.1%"></i>6.0</span></div>
</figure>

<div data-at="chart-end"></div>

I use about two commas per hundred words. Claude uses almost six. Claude also puts a comma before *and* or *or* ten times as often as I do.

Only the style network beats the comma counter. It gets 133 of 136 passages right. Six topics is a small test, but the style network stays ahead when we draw the topics again at random.

<div data-at="outside"></div>

## Posts from outside the test

Claude wrote [CCC wings are dumb](/posts/ccc-wings-are-dumb), and no model trained on it. The style network catches 33 of its 43 passages. The comma counter catches 38. Claude also wrote [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas), and there it tried to sound like me. The style network catches 5 of those 13 passages. The grammar model catches 11.

So the model that wins the test is also the easiest to fool with a disguise.

A humanizer did not help. The [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) is a set of rules that makes text read less like AI. Claude once rewrote the CCC post with those rules. The style network caught 35 of 43 passages before the rewrite and 36 of 45 after it.

<div data-at="versions"></div>

## Six versions of this post

Claude also wrote this post. It wrote the post six times, with the same facts and a different setting each time. This is how many passages of each version the models call AI:

<div data-at="versions-start"></div>

| AI passages by model | 1 | 2 | 3 | 4 | 5 | 6 |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| Claude at full slop | 6/6 | 3/6 | 6/6 | 5/6 | 2/6 | 6/6 |
| Claude without instructions | 6/6 | 4/6 | 6/6 | 5/6 | 1/6 | 6/6 |
| Claude after the STE80 Humanizer | 1/5 | 4/5 | 4/5 | 3/5 | 0/5 | 5/5 |
| Claude with the commas taken out | 0/6 | 4/6 | 3/6 | 4/6 | 1/6 | 4/6 |
| Claude pretending to be Jaap | 0/7 | 4/7 | 1/7 | 1/7 | 1/7 | 0/7 |
| Claude as Jaap, with typos | 0/7 | 4/7 | 0/7 | 0/7 | 1/7 | 0/7 |

<div data-at="versions-end"></div>

The humanizer fools the comma counter, but the style network still catches every passage. The version without commas does a little better. The versions that imitate me get away. Claude had an advantage there, because it already knew what the models look for.

<div data-at="caution"></div>

## What a detector cannot do

These models know two writers, and they always choose one of them. I gave them the first chapters of *Alice in Wonderland*. The comma counter said that AI wrote every passage. Lewis Carroll died in 1898, so he has a good alibi. He liked commas.

Every AI detector has this problem. It detects a style, and some humans write in that style.

The experiment has a weakness. The Claude that built the detector also wrote the training texts, and it had read my posts first. The code, the texts and the results are [in the repository of this blog](https://github.com/southriverai/southriverblog/tree/main/style-detector).

</div>

<div class="version" data-version="no-commas" data-order="3" data-name="Claude with the commas taken out" data-note="Model 6 calls 4 of 6 passages AI" hidden>

Some of the posts on this blog are mine and some were written by an AI. You can usually tell which is which. Mine arrived with typos and with sentences that ran on for half a paragraph. There was also at least one "plastic back" that was meant to be a bag. The AI posts arrived clean. So this blog has a slob and it has slop. I wanted to know whether a machine could tell them apart.

I asked Claude to build a detector for its own writing. It's a little like asking the fox to design the lock on the henhouse. But the result works and what it learned along the way was more interesting than I expected.

<div data-at="setup"></div>

## The setup

We started with six posts I wrote myself in the state they were in before any AI touched them. Claude then wrote its own version of each one on the same six topics. We cut all of the texts into passages of about a hundred words and asked each model a simple question: who wrote this? Every model was tested on a topic it had never seen from either of us so it couldn't win by learning that thermals mean Jaap.

Then we lined up six models from very simple to fairly sophisticated:

1. **Counting commas.** If there are too many then it was the robot.
2. **Burrows's Delta.** A classic method from 2002 that scholars use to settle who wrote an old play. It compares how often each writer uses the 150 most common words.
3. **Grammar and rhythm.** A small trained model with 174 measurements that cover words like *the* and *some* as well as punctuation and sentence length.
4. **Runs of three characters.** The text is chopped into fragments of three letters and the model trains on the 2000 most common ones.
5. **Meaning embeddings.** A neural network turns each passage into 384 numbers that describe what it's about.
6. **Style embeddings.** A similar network called StyleDistance that was trained to ignore the topic and capture only how something is written.

<div data-at="results"></div>

## The results

<div data-at="models-start"></div>

| Model | Jaap's passages right | Claude's passages right | Average |
| :---- | :---- | :---- | :---- |
| 1. Counting commas | 95 of 106 | 26 of 30 | 88% |
| 2. Burrows's Delta | 80 of 106 | 24 of 30 | 78% |
| 3. Grammar and rhythm | 87 of 106 | 27 of 30 | 86% |
| 4. Runs of three characters | 99 of 106 | 21 of 30 | 82% |
| 5. Meaning embeddings | 66 of 106 | 19 of 30 | 63% |
| 6. Style embeddings | 103 of 106 | 30 of 30 | **99%** |

<div data-at="models-end"></div>

Two things stand out. The first is that the meaning model is barely better than a coin flip. That makes sense: we wrote about the same topics so meaning is exactly the thing that doesn't give us away. The second is that counting commas beats four of the five more advanced methods.

<div data-at="chart-start"></div>

<figure class="bars" role="img" aria-label="Commas per 100 words. Jaap, six posts 2.1, Claude imitating Jaap 4.4, Claude, the same six topics 5.7, CCC wings are dumb 6.0.">
<figcaption>Commas per 100 words</figcaption>
<div class="me">Jaap, six posts<span><i style="width:29.9%"></i>2.1</span></div>
<div>Claude imitating Jaap<span><i style="width:62.8%"></i>4.4</span></div>
<div>Claude, the same six topics<span><i style="width:82.0%"></i>5.7</span></div>
<div>CCC wings are dumb<span><i style="width:86.1%"></i>6.0</span></div>
</figure>

<div data-at="chart-end"></div>

I use about two commas per hundred words and Claude uses almost six. It's especially fond of a comma right before *and* or *or* which it uses ten times as often as I do.

Only the style network does better with 133 of 136 passages right. Six topics isn't a lot of evidence but that lead holds up when the topics are redrawn at random.

<div data-at="outside"></div>

## Out in the wild

The lab is one thing and real posts are another. [CCC wings are dumb](/posts/ccc-wings-are-dumb) was written by Claude and never used for training. The style network catches 33 of its 43 passages while the comma counter catches 38. [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas) was also written by Claude but this time it was trying to sound like me. There the style network catches only 5 of 13 and the grammar model catches 11.

In other words: the best model in the lab is the easiest one to fool with a disguise.

A humanizer didn't help at all. The CCC post was once rewritten with the rules of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) which exist to make text read less like AI. The style network caught 35 of 43 passages before the rewrite and 36 of 45 after it.

<div data-at="versions"></div>

## Six versions of this post

This post was also written by Claude. In fact it was written six times with the same facts and a different setting each time. Here's how many passages of each version the models call AI:

<div data-at="versions-start"></div>

| AI passages by model | 1 | 2 | 3 | 4 | 5 | 6 |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| Claude at full slop | 6/6 | 3/6 | 6/6 | 5/6 | 2/6 | 6/6 |
| Claude without instructions | 6/6 | 4/6 | 6/6 | 5/6 | 1/6 | 6/6 |
| Claude after the STE80 Humanizer | 1/5 | 4/5 | 4/5 | 3/5 | 0/5 | 5/5 |
| Claude with the commas taken out | 0/6 | 4/6 | 3/6 | 4/6 | 1/6 | 4/6 |
| Claude pretending to be Jaap | 0/7 | 4/7 | 1/7 | 1/7 | 1/7 | 0/7 |
| Claude as Jaap, with typos | 0/7 | 4/7 | 0/7 | 0/7 | 1/7 | 0/7 |

<div data-at="versions-end"></div>

The pattern is clear. The humanizer fools the comma counter but the style network still catches all of it. Taking out the commas helps a little more. The versions that imitate me are the ones that get away. Claude did have an advantage there because by then it knew what the models were looking for.

<div data-at="caution"></div>

## A word of caution

These models know exactly two writers and they will always pick one of them. I gave them the opening chapters of *Alice in Wonderland* and the comma counter declared every single passage to be AI. Lewis Carroll died in 1898 so he has a decent alibi. He just liked commas.

That's worth remembering for every AI detector. It doesn't detect AI. It detects a style and somewhere there's a human who writes that way.

The experiment isn't perfectly clean either. The Claude texts used for training were written by the same Claude that built the detector after it had read my posts. The code and the texts and all of the results are [in this blog's repository](https://github.com/southriverai/southriverblog/tree/main/style-detector).

</div>

<div class="version" data-version="full-slob" data-order="5" data-name="Claude as Jaap, with typos" data-note="Model 6 calls 0 of 7 passages AI" hidden>

Some of the posts on this blog where written by me and some by an AI. My own posts came with typos and sentences that run on for half a paragraph and at least one plastic back that should of been a bag while the AI posts had none of that. So there is a slob on this blog and there is slop on this blog and i wanted a machine that can tell the two apart. 

I asked Claude which is the AI in question to build a detector for its own writing. That is a bit like asking the fox to design the lock on the henhouse but it did come back with something that works.

<div data-at="setup"></div>

## How to catch a robot

The recipe is simple. Take six posts I wrote myself as they where before any AI was allowed to touch them and let Claude write its own version of the same six topics. Then you cut everything into passages of about a hundred words and ask a model who wrote which. A model is always tested on a topic it has never seen by either of us because otherwise it just learns that the word thermal means Jaap which is true but not very intresting.

There is more then one way to do this so we lined up six of them from very stupid to very clever:

1. **Counting commas.** To many and it was the robot  
2. **Burrows's Delta.** The classic from 2002 that scholars use to find out who really wrote some old play by comparing how often you use the 150 most common words  
3. **Grammar and rhythm.** A small trained model with 174 measurements of things like *the* and *some* and punctuation and the length of your sentences  
4. **Runs of three characters.** Chop the text into tiny pieces of three characters and train on the 2000 most common ones  
5. **Meaning embeddings.** A neural network that turns every passage into 384 numbers that describe what it is about  
6. **Style embeddings.** A similar network called StyleDistance that was trained to ignore what you say and only look at how you say it

<div data-at="results"></div>

## Who won?

<div data-at="models-start"></div>

| Model | Jaap's passages right | Claude's passages right | Average |
| :---- | :---- | :---- | :---- |
| 1. Counting commas | 95 of 106 | 26 of 30 | 88% |
| 2. Burrows's Delta | 80 of 106 | 24 of 30 | 78% |
| 3. Grammar and rhythm | 87 of 106 | 27 of 30 | 86% |
| 4. Runs of three characters | 99 of 106 | 21 of 30 | 82% |
| 5. Meaning embeddings | 66 of 106 | 19 of 30 | 63% |
| 6. Style embeddings | 103 of 106 | 30 of 30 | **99%** |

<div data-at="models-end"></div>

The network that knows what everything means is barely better than a coin. If you think about it that makes sense since we both wrote about the same six things so the meaning is exactly the part that does not give us away. What I find more painfull for the field of machine learning is that counting commas beats four out of the five more advanced methods.

<div data-at="chart-start"></div>

<figure class="bars" role="img" aria-label="Commas per 100 words. Jaap, six posts 2.1, Claude imitating Jaap 4.4, Claude, the same six topics 5.7, CCC wings are dumb 6.0.">
<figcaption>Commas per 100 words</figcaption>
<div class="me">Jaap, six posts<span><i style="width:29.9%"></i>2.1</span></div>
<div>Claude imitating Jaap<span><i style="width:62.8%"></i>4.4</span></div>
<div>Claude, the same six topics<span><i style="width:82.0%"></i>5.7</span></div>
<div>CCC wings are dumb<span><i style="width:86.1%"></i>6.0</span></div>
</figure>

<div data-at="chart-end"></div>

I use about two of them per hundred words and Claude uses almost six and it especially likes to put one right before *and* or *or* which it does ten times as often as me.

Only the style network does better and gets 133 out of 136 passages right. Now lets be honest six topics is not a lot of data but if I redraw the topics at random the style network keeps it's lead.

<div data-at="outside"></div>

## Out of the lab

[CCC wings are dumb](/posts/ccc-wings-are-dumb) was written by Claude and none of the models trained on it. The style network catches 33 of its 43 passages and the comma counter 38. Then there is [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas) which Claude wrote while trying to sound like me and there the style network catches only 5 out of 13 while the grammar model still gets 11. So the best model in the lab is also the easiest one to fool with a fake mustache. 

You can also download a disguise. At some point the CCC post was rewritten with the rules of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) that should make a text read less like AI. The style network caught 35 out of 43 passages before the rewrite and 36 out of 45 after it. Great succes!

<div data-at="versions"></div>

## Six versions of this post

A small confesion. This post was also written by Claude and actually it was written six times with the same facts but a different setting every time. This is how many passages of each version the models call AI:

<div data-at="versions-start"></div>

| AI passages by model | 1 | 2 | 3 | 4 | 5 | 6 |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| Claude at full slop | 6/6 | 3/6 | 6/6 | 5/6 | 2/6 | 6/6 |
| Claude without instructions | 6/6 | 4/6 | 6/6 | 5/6 | 1/6 | 6/6 |
| Claude after the STE80 Humanizer | 1/5 | 4/5 | 4/5 | 3/5 | 0/5 | 5/5 |
| Claude with the commas taken out | 0/6 | 4/6 | 3/6 | 4/6 | 1/6 | 4/6 |
| Claude pretending to be Jaap | 0/7 | 4/7 | 1/7 | 1/7 | 1/7 | 0/7 |
| Claude as Jaap, with typos | 0/7 | 4/7 | 0/7 | 0/7 | 1/7 | 0/7 |

<div data-at="versions-end"></div>

The humanizer fools the comma counter but the style network still catches all of it and taking out the commas helps a little more. What really works is pretending to be me but to be fair Claude was cheating a bit because by then it knew exactly what the models where looking for.

<div data-at="caution"></div>

## Alice in Wonderland was written by a robot

Before you run of to accuse your colleagues there is a catch. These models know exactly two writers and will always pick one of us. I gave them the opening chapters of *Alice in Wonderland* and the comma counter says every single passage was written by AI. Lewis Carroll died in 1898 so he has a decent alibi he just liked commas.

That is something to keep in mind for every AI detector and not only for these. It never detects AI it detects a style and somewhere there is always some poor human that writes like that.

This is also not the cleanest experiment in the world. The Claude texts used for training where written by the same Claude that build the detector and it had read my posts by then. The code and all the texts and the results are [in the repository of this blog](https://github.com/southriverai/southriverblog/tree/main/style-detector).

</div>

<link rel="stylesheet" href="/style-detector/versions.css">
<script type="module" src="/style-detector/versions.js"></script>

## Can Claude learn to be me?

At this point I had a machine that writes and a machine that catches it. Anyone who has worked in machine learning knows what comes next: you let them fight. In a generative adversarial network (GAN) a forger and a detective are trained against each other. The forger gets better at forging, the detective gets better at catching him and if all goes well you end up with a very good forger.

This is not a real GAN. Nothing inside Claude changes when it loses, it only gets to see its scores and try again. The detective does learn. After every round it was trained again on all the fakes so far. Both sides also got a pile of old essays from my personal drive. You don't get to read those, some of them are terrible. And I kept 19 passages from this blog out of the training to check that the detective does not start arresting me.

We did five rounds. Claude wrote ten passages in my voice, got its scores and rewrote the ones that got caught. This is how many of the ten the style network caught:

| Round | First try | After rewriting |
|---|---|---|
| 1 | 0 | no need |
| 2 | 4 | 0 |
| 3 | 10 | 9 |
| 4 | 7 | 7 |
| 5 | 10 | 10 |

The first round was a bit embarrassing for the detective. It had only ever seen Claude write like Claude, so a Claude with a fake mustache walked straight past it. In round two the forger escaped again but that took two rewrites and it had to cheat. It found out that dry and boring text gets a better score, so it became dry and boring. This is called gaming the metric.

After that it was over. The detective had seen enough mustaches. Claude tried being chatty, being formal, longer passages, more numbers and even typos. Nothing worked for long.

For the final exam Claude wrote twelve new passages and got no feedback at all. The detective from before the fight catches none of them. The detective from after the fight catches all twelve and does not accuse me once in 19 passages. So Claude did not learn to be me, but it was an excellent sparring partner for the machine that catches it.

There is a catch of course. When I take my old essays out of the training, the new detective still catches all twelve fakes but it also calls 5 of my 44 essay passages AI. It is a small experiment with one forger, and that forger had read my posts and knew how the detective works.

Then I asked both sides to try harder. The detective became a jury of four: the style network, the grammar model, the three character model and a small language model that measures how predictable every word is. The forger got two more rounds and a clear instruction to be less predictable. For the second exam it wrote twelve more passages and the jury caught all twelve. The jury is also a bit nicer to me. I gave it 122 passages of my own, each time from a text it had never seen. The style network alone accused me of being Claude 12 times and the jury 7 times. So if you ever get accused of being a robot, ask for a jury.

What gave it away? This is a guess and not something we measured, but Claude can copy my commas and my jokes. It has a harder time not finishing its thoughts. Every passage it writes is a tidy little essay with a clever last sentence. Mine just stop when I run out of coffee.

## Try it yourself

Paste something below and model 3 will judge it. It runs in your own browser and the text does not go anywhere. Blue sounds like Jaap and orange sounds like the machine. When the score is too close to call it says so.

<div id="style-detector"><p><em>The box to paste your text in appears here on the blog.</em></p></div>
<link rel="stylesheet" href="/style-detector/tool.css">
<script type="module" src="/style-detector/tool.js"></script>

## The code

The code of all 6 models, every text they were tested on and the results are on GitHub: [southriverblog/style-detector](https://github.com/southriverai/southriverblog/tree/main/style-detector). My old essays from the final chapter stay private, so for that part you will only find [the code and the scores](https://github.com/southriverai/southriverblog/tree/main/style-detector/jury).
