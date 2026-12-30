# Let's talk about slop

*Written by Claude, in six versions. Flip between them with the bar at the bottom. [Code and results](https://github.com/southriverai/southriverblog/tree/main/style-detector).*

<div class="version" data-version="jaap" data-order="4" data-name="Claude pretending to be Jaap" data-note="Model 6 calls 0 of 7 passages AI">

## Why is slop so hard to read?

AI does not know what is important. Ask it what to check before a flight and it tells you to check the weather and your equipment and your clothing and your physical condition. But the weather can kill you and the wrong jacket just makes you cold. According to AI it all matters soooo much and nothing gets left out so you have to do the sorting yourself and that is tiring.

My own posts have other problems. They have typos and sentences that run on for half a paragraph and at least one plastic back that should have been a bag. So there is slop on this blog and there is also a slob. I asked Claude, who wrote the slop, to build a detector that can tell the two of us apart. That is a bit like asking the fox to design the lock on the henhouse but it did come back with something that works. It can't tell you if a text is worth reading, only which of us wrote it.

<div data-at="setup"></div>

## How to catch a robot

We took six posts I wrote myself as they were before any AI was allowed to touch them and Claude wrote its own version of the same six topics. Then we cut everything into passages of about a hundred words and asked a model who wrote which. A model is always tested on a topic it has not seen before because otherwise it just learns that the word thermal means Jaap.

There is more than one way to do this so we lined up six models from very stupid to very clever:

1. **Counting commas.** Too many and it was the robot.
2. **Burrows's Delta.** Scholars have used this one since 2002 to find out who really wrote some old play. It compares how often you use the 150 most common words.
3. **Grammar and rhythm.** A small model with 174 measurements of things like *the* and *some* and the length of your sentences.
4. **Runs of three characters.** Chop the text into pieces of three characters and look at the 2000 most common ones.
5. **Meaning embeddings.** A neural network that turns a passage into 384 numbers that describe what it is about.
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

The style network won and gets 133 out of 136 passages right. The network that knows what everything means is barely better than a coin but we both wrote about the same six things so I suppose there was not much for it to find. What I find more painful for the field of machine learning is that counting commas comes second.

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

I use about two commas per hundred words and Claude uses almost six. It especially likes to put one right before *and* or *or* which it does ten times as often as I do.

<div data-at="outside"></div>

## Out of the lab

Six topics is not a lot so we also tried two posts that none of the models had trained on. [CCC wings are dumb](https://github.com/southriverai/southriverblog/blob/main/style-detector/data/test/ccc-wings-are-dumb.md) was written by Claude and the style network catches 33 of its 43 passages. The comma counter gets 38. [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas) was also written by Claude but there it was trying to sound like me and the style network only catches 5 out of 13. So the best model in the lab is easy to fool with a fake mustache.

There are also tools that should make a text sound less like AI. We rewrote the CCC post with the rules of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) and the style network went from 35 out of 43 passages to 36 out of 45. Great success!

<div data-at="caution"></div>

## Alice in Wonderland was written by a robot

Before you run off to accuse your colleagues you should know that these models have only ever met two writers and will always pick one of us. I gave them the opening chapters of *Alice in Wonderland* and according to the comma counter every single passage was written by AI. Lewis Carroll died in 1898 so he has a decent alibi.

I suspect other AI detectors have the same problem. They look for a style and somewhere there is some poor human who just writes like that.

<div data-at="versions"></div>

## Six versions of this post

This post was also written by Claude. It did so six times with the same facts and you can flip between them with the bar at the bottom. This is how many passages of each version the models call AI:

<div data-at="versions-start"></div>

| AI passages by model | 1 | 2 | 3 | 4 | 5 | 6 |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| Claude at full slop | 7/7 | 4/7 | 7/7 | 6/7 | 2/7 | 7/7 |
| Claude without instructions | 7/7 | 5/7 | 7/7 | 7/7 | 3/7 | 6/7 |
| Claude after the STE80 Humanizer | 3/7 | 5/7 | 5/7 | 3/7 | 1/7 | 2/7 |
| Claude with the commas taken out | 0/7 | 5/7 | 3/7 | 2/7 | 2/7 | 3/7 |
| Claude pretending to be Jaap | 0/7 | 4/7 | 0/7 | 0/7 | 1/7 | 0/7 |
| Claude as Jaap, with typos | 0/7 | 3/7 | 0/7 | 0/7 | 1/7 | 0/7 |

<div data-at="versions-end"></div>

This time the humanizer did help and the style network only catches 2 of its 7 passages. Taking out the commas works about as well. But what really works is pretending to be me because then four of the six models don't catch a single passage. To be fair Claude knew exactly what they were looking for.

<div data-at="match"></div>

## Can Claude learn to be me?

So now I had a machine that writes like me and a machine that catches it and the obvious thing to do is let them fight. In machine learning this is called a GAN. In a real one both sides learn but here Claude only got to see its scores and try again while the detector was trained again on all the fakes after every round. Both of them also got a pile of my old essays which you don't get to read because some of them are terrible.

Claude wrote ten passages per round. In the first round the detector caught none of them which was a bit embarrassing but it had never seen Claude do an impression before. Claude then tried being boring and being chatty and at some point even typos. By round five all ten were caught and rewriting them did not help.

For the final exam we used a jury of four models and Claude wrote twelve new passages without seeing any scores. The jury caught all twelve. It also accused me in 7 out of 122 passages that I really did write myself so perhaps don't use it in court. And it has only practiced on one forger so somebody else pretending to be me may still get away with it.

</div>

<div class="version" data-version="full-slop" data-order="0" data-name="Claude at full slop" data-note="Model 6 calls 7 of 7 passages AI" hidden>

## The hidden cost of slop

In today's fast-paced digital landscape, we've all been there: you're three paragraphs into an article, and you've learned... nothing. Why? Because AI doesn't know what's important. Ask it what to check before a flight, and it delivers the weather, your equipment, your clothing, and your physical condition — each one crucial, each one critical. But the weather can kill you. The wrong jacket? It just makes you cold. When everything matters, nothing does.

My own posts tell a different story — messy, meandering, and gloriously human, complete with typos, sprawling sentences, and a now-legendary "plastic back" that should have been a bag. Slop, meet slob. So I did something bold: I asked Claude, the very AI behind the slop, to build a detector that could tell us apart. It's not just asking the fox to guard the henhouse — it's asking the fox to design the lock. And here's the thing: it worked. It won't tell you whether a text is worth your time. It will tell you which of us wrote it.

<div data-at="setup"></div>

## Setting the stage

Let's dive in. We took six posts I wrote myself, untouched by any AI, and had Claude craft its own take on the same six topics. We sliced everything into passages of roughly a hundred words, and we posed one deceptively simple question: who wrote this? Crucially, every model was tested on a topic it had never seen before. No shortcuts. No cheating. Just style.

Here are the six contenders, from delightfully simple to seriously sophisticated:

1. **Counting commas:** Sometimes, less is more. Too many commas? It's the robot.
2. **Burrows's Delta:** A timeless classic, trusted by scholars since 2002 to unmask the authors of old plays, comparing how often each writer uses the 150 most common words.
3. **Grammar and rhythm:** A nimble model that weaves together 174 measurements — from words like *the* and *some*, to punctuation, to the very length of a sentence.
4. **Runs of three characters:** Text, chopped into three-character fragments, with the 2,000 most common ones revealing hidden patterns.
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

Let that sink in. The style network takes the crown, with a remarkable 133 of 136 passages right. The meaning network — a genuine marvel of modern AI — barely outperforms a coin flip, because when two writers cover the same topics, meaning isn't the signal; it's the noise. And the runner-up? Not a neural network. Not a sophisticated algorithm. The humble comma counter.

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

<div data-at="outside"></div>

## Into the wild

But six topics can only take you so far, and the lab is not the real world. So we unleashed our models on two posts they had never trained on. First up: [CCC wings are dumb](https://github.com/southriverai/southriverblog/blob/main/style-detector/data/test/ccc-wings-are-dumb.md), written by Claude. The style network catches 33 of its 43 passages, while the comma counter catches an impressive 38. Then came the real test: [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas), where Claude was actively trying to sound like me. The style network? Just 5 of 13. The champion of the lab, defeated by a disguise.

And what about humanizers, the tools that promise to make text sound less like AI? We put one to the test, rewriting the CCC post with the rules of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer). The style network caught 35 of 43 passages before, and 36 of 45 after. The mask didn't slip — it was never on.

<div data-at="caution"></div>

## A cautionary tale

It's important to note that these models have only ever met two writers, and they will always choose one of them. When I fed them the opening chapters of *Alice in Wonderland*, the comma counter flagged every single passage as AI. Lewis Carroll died in 1898 — a rock-solid alibi.

And that points to a deeper truth, one that likely extends to other AI detectors, too. They don't detect AI — they detect style. And somewhere out there, a very real human is writing in exactly that style.

<div data-at="versions"></div>

## One post, six voices

Now for the twist: this post was written by Claude, too. Not once, but six times — same facts, different voices, all just a tap away in the bar at the bottom. Here's how many passages of each version the models call AI:

<div data-at="versions-start"></div>

| AI passages by model | 1 | 2 | 3 | 4 | 5 | 6 |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| Claude at full slop | 7/7 | 4/7 | 7/7 | 6/7 | 2/7 | 7/7 |
| Claude without instructions | 7/7 | 5/7 | 7/7 | 7/7 | 3/7 | 6/7 |
| Claude after the STE80 Humanizer | 3/7 | 5/7 | 5/7 | 3/7 | 1/7 | 2/7 |
| Claude with the commas taken out | 0/7 | 5/7 | 3/7 | 2/7 | 2/7 | 3/7 |
| Claude pretending to be Jaap | 0/7 | 4/7 | 0/7 | 0/7 | 1/7 | 0/7 |
| Claude as Jaap, with typos | 0/7 | 3/7 | 0/7 | 0/7 | 1/7 | 0/7 |

<div data-at="versions-end"></div>

And here's where it gets interesting. This time, the humanizer actually delivered: the style network catches only 2 of its 7 passages. Taking out the commas? Nearly as effective. But the true masters of disguise are the versions that imitate me — four of the six models don't catch a single passage. To be fair, Claude had a secret weapon: it knew exactly what they were looking for.

<div data-at="match"></div>

## The ultimate showdown

Which raises a tantalizing question: can Claude learn to be me? On one side, a machine that writes like me. On the other, a machine that catches it. The stage was set for an epic duel, inspired by a powerful machine learning idea known as a GAN. In a real GAN, both sides learn. Here, Claude could only study its scores and try again, while the detector was retrained on every fake after every round. Both sides also received a treasure trove of my old essays — which will remain private, because some of them are, frankly, terrible.

Each round, Claude crafted ten passages. Round one? A total triumph for the forger: the detector, which had never seen Claude imitate anyone, caught none of them. Undeterred, the detector learned. Claude tried being boring. It tried being chatty. It even tried typos. But by round five, all ten were caught — and rewriting them changed nothing.

Then came the final exam: twelve brand-new passages, no scores, and a jury of four models. The verdict? All twelve, caught. But no jury is perfect: it also accused me in 7 of 122 passages that I genuinely wrote myself. And because it has only ever trained against one forger, a different impostor might still slip through. The journey, it seems, is only just beginning.

</div>

<div class="version" data-version="plain" data-order="1" data-name="Claude without instructions" data-note="Model 6 calls 6 of 7 passages AI" hidden>

## Why slop is hard to read

AI doesn't know what is important. Ask it what to check before a flight, and it will list the weather, your equipment, your clothing, and your physical condition, all in the same tone. But the weather can kill you, and the wrong jacket only makes you cold. When everything matters equally and nothing is left out, the reader has to do the sorting, and that's tiring.

My own posts have different problems: typos, sentences that run on for half a paragraph, and at least one "plastic back" that was meant to be a bag. So this blog has slop, and it also has a slob. I asked Claude, who wrote the slop, to build a detector that could tell us apart. It's a little like asking the fox to design the lock on the henhouse, but the result works. It can't say whether a text is worth reading, only which of us wrote it.

<div data-at="setup"></div>

## The setup

We started with six posts I wrote myself, in the state they were in before any AI touched them. Claude then wrote its own version of each one, on the same six topics. We cut all of the texts into passages of about a hundred words and asked each model who wrote them. Every model was tested on a topic it had never seen, so it couldn't win by learning that thermals mean Jaap.

We compared six models, from very simple to fairly sophisticated:

1. **Counting commas.** If there are too many, it was the robot.
2. **Burrows's Delta.** A method scholars have used since 2002 to settle who wrote an old play. It compares how often each writer uses the 150 most common words.
3. **Grammar and rhythm.** A small model with 174 measurements, covering words like *the* and *some*, punctuation, and sentence length.
4. **Runs of three characters.** The text is chopped into pieces of three characters, and the model looks at the 2,000 most common ones.
5. **Meaning embeddings.** A neural network turns each passage into 384 numbers that describe what it's about.
6. **Style embeddings.** A similar network called StyleDistance, trained to ignore the topic and capture only how something is written.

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

The style network wins, with 133 of 136 passages right. The meaning network is barely better than a coin flip, which makes sense: we wrote about the same topics, so meaning doesn't give either of us away. The surprise is second place, which goes to counting commas.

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

<div data-at="outside"></div>

## Outside the lab

Six topics isn't much evidence, so we also tried two posts that no model had trained on. [CCC wings are dumb](https://github.com/southriverai/southriverblog/blob/main/style-detector/data/test/ccc-wings-are-dumb.md) was written by Claude. The style network catches 33 of its 43 passages, and the comma counter catches 38. [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas) was also written by Claude, but there it was trying to sound like me, and the style network catches only 5 of 13. The best model in the lab turns out to be easy to fool with a disguise.

There are also tools that promise to make a text sound less like AI. We rewrote the CCC post with the rules of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer), and it didn't help: the style network caught 35 of 43 passages before the rewrite and 36 of 45 after it.

<div data-at="caution"></div>

## A word of caution

These models have only ever met two writers, and they will always pick one of them. I gave them the opening chapters of *Alice in Wonderland*, and the comma counter attributed every single passage to AI. Lewis Carroll died in 1898, so he has a decent alibi.

Other AI detectors probably share this problem. They recognize a style, and somewhere there's a human who simply writes that way.

<div data-at="versions"></div>

## Six versions of this post

This post was also written by Claude. It was written six times, with the same facts, and you can flip between the versions with the bar at the bottom. Here's how many passages of each version the models call AI:

<div data-at="versions-start"></div>

| AI passages by model | 1 | 2 | 3 | 4 | 5 | 6 |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| Claude at full slop | 7/7 | 4/7 | 7/7 | 6/7 | 2/7 | 7/7 |
| Claude without instructions | 7/7 | 5/7 | 7/7 | 7/7 | 3/7 | 6/7 |
| Claude after the STE80 Humanizer | 3/7 | 5/7 | 5/7 | 3/7 | 1/7 | 2/7 |
| Claude with the commas taken out | 0/7 | 5/7 | 3/7 | 2/7 | 2/7 | 3/7 |
| Claude pretending to be Jaap | 0/7 | 4/7 | 0/7 | 0/7 | 1/7 | 0/7 |
| Claude as Jaap, with typos | 0/7 | 3/7 | 0/7 | 0/7 | 1/7 | 0/7 |

<div data-at="versions-end"></div>

This time the humanizer did help: the style network catches only 2 of its 7 passages. Taking out the commas works about as well. What works best is imitating me, because then four of the six models don't catch a single passage. To be fair, Claude knew exactly what they were looking for.

<div data-at="match"></div>

## Can Claude learn to be me?

At this point I had a machine that writes like me and a machine that catches it, so the obvious next step was to let them compete. In machine learning, this idea is called a GAN. In a real one, both sides learn. Here, Claude only saw its scores and tried again, while the detector was retrained on all of the fakes after every round. Both sides also got a pile of my old essays, which will stay private, because some of them are terrible.

Claude wrote ten passages per round. In the first round, the detector caught none of them, because it had never seen Claude imitate anyone. Claude then tried being boring, being chatty, and even making typos. By round five, all ten were caught, and rewriting them didn't help.

For the final exam, we used a jury of four models, and Claude wrote twelve new passages without seeing any scores. The jury caught all twelve. It also accused me in 7 of 122 passages that I did write myself, so it isn't ready for court. And it has only practiced on one forger, so someone else imitating me might still get through.

</div>

<div class="version" data-version="humanizer" data-order="2" data-name="Claude after the STE80 Humanizer" data-note="Model 6 calls 2 of 7 passages AI" hidden>

## Why slop is hard to read

AI does not know what is important. Ask it what to check before a flight. It tells you to check the weather, your equipment, your clothing and your physical condition. But the weather can kill you, and the wrong jacket only makes you cold. AI gives everything the same importance and leaves nothing out. The reader must then find the important parts, and that is tiring.

My own posts have different problems. They have typos and very long sentences. In one of them, a plastic bag became a "plastic back". So this blog has slop, and it also has a slob. Claude wrote the slop. I asked Claude to build a detector that can tell the two of us apart. That is like asking the fox to design the lock on the henhouse, but the detector works. It cannot tell you if a text is worth reading. It can only tell you which of us wrote it.

<div data-at="setup"></div>

## How the test works

We took six posts that I wrote myself. We used the versions from before any AI changed them. Claude wrote its own post on each of the six topics. We cut all the texts into passages of about a hundred words. Then we asked each model who wrote each passage. We always tested a model on a topic that it had not seen before.

We compared six models. The simplest is first:

1. Counting commas. A text with too many commas is by the robot.
2. Burrows's Delta. Scholars have used this method since 2002 to find the author of an old play. It compares how often each writer uses the 150 most common words.
3. Grammar and rhythm. This is a small model with 174 measurements. It measures words such as *the* and *some*, punctuation and the length of sentences.
4. Runs of three characters. This model cuts the text into pieces of three characters. It looks at the 2,000 most common pieces.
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

The style network won. It gets 133 of 136 passages right. The meaning network is only a little better than a coin. Claude and I wrote about the same topics, so the meaning does not show who the writer is. The comma counter came second.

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

<div data-at="outside"></div>

## Posts from outside the test

Six topics is a small test. We also used two posts that no model had trained on. Claude wrote [CCC wings are dumb](https://github.com/southriverai/southriverblog/blob/main/style-detector/data/test/ccc-wings-are-dumb.md). The style network catches 33 of its 43 passages, and the comma counter catches 38. Claude also wrote [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas), but there it tried to sound like me. The style network catches only 5 of those 13 passages. A disguise can fool the model that won the test.

Some tools make a text sound less like AI. The [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) is a set of rules for this. We rewrote the CCC post with those rules, but they did not help. The style network caught 35 of 43 passages before the rewrite and 36 of 45 after it.

<div data-at="caution"></div>

## What a detector cannot do

These models know only two writers, and they always choose one of them. I gave them the first chapters of *Alice in Wonderland*. The comma counter said that AI wrote every passage. Lewis Carroll died in 1898, so he has a good alibi.

Other AI detectors probably have the same problem. They look for a style, and some humans write in that style.

<div data-at="versions"></div>

## Six versions of this post

Claude also wrote this post. It wrote the post six times, with the same facts each time. Use the bar at the bottom to change the version. This is how many passages of each version the models call AI:

<div data-at="versions-start"></div>

| AI passages by model | 1 | 2 | 3 | 4 | 5 | 6 |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| Claude at full slop | 7/7 | 4/7 | 7/7 | 6/7 | 2/7 | 7/7 |
| Claude without instructions | 7/7 | 5/7 | 7/7 | 7/7 | 3/7 | 6/7 |
| Claude after the STE80 Humanizer | 3/7 | 5/7 | 5/7 | 3/7 | 1/7 | 2/7 |
| Claude with the commas taken out | 0/7 | 5/7 | 3/7 | 2/7 | 2/7 | 3/7 |
| Claude pretending to be Jaap | 0/7 | 4/7 | 0/7 | 0/7 | 1/7 | 0/7 |
| Claude as Jaap, with typos | 0/7 | 3/7 | 0/7 | 0/7 | 1/7 | 0/7 |

<div data-at="versions-end"></div>

This time the humanizer helped. The style network catches only 2 of its 7 passages. The version without commas does about as well. The versions that imitate me do best. Four of the six models do not catch one passage of them. But Claude knew what the models look for.

<div data-at="match"></div>

## Can Claude learn to write like me?

I now had a machine that writes like me and a machine that catches it. The next step was a contest between them. In machine learning, this idea is called a GAN. In a real GAN, both sides learn. In our contest, Claude only saw its scores and tried again. We trained the detector again on all the fakes after each round. Both sides also got a set of my old essays. The essays stay private, because some of them are terrible.

Claude wrote ten passages in each round. In the first round, the detector caught none of them. It had not seen Claude imitate a person before. Claude then tried a boring style, a chatty style and typos. In round five, the detector caught all ten. Claude rewrote them, but the detector caught them again.

For the final exam, we used a jury of four models. Claude wrote twelve new passages and did not see any scores. The jury caught all twelve. The jury also made mistakes. It said that AI wrote 7 of 122 passages that I wrote myself. It has practiced on only one forger, so a different forger can possibly still fool it.

</div>

<div class="version" data-version="no-commas" data-order="3" data-name="Claude with the commas taken out" data-note="Model 6 calls 3 of 7 passages AI" hidden>

## Why slop is hard to read

AI doesn't know what is important. Ask it what to check before a flight and it will list the weather and your equipment and your clothing and your physical condition in exactly the same tone. But the weather can kill you and the wrong jacket only makes you cold. When everything matters equally and nothing is left out the reader has to do the sorting. That's tiring.

My own posts have different problems. There are typos and sentences that run on for half a paragraph and at least one "plastic back" that was meant to be a bag. So this blog has slop and it also has a slob. Claude wrote the slop and I asked it to build a detector that could tell us apart. It's a little like asking the fox to design the lock on the henhouse but the result works. It can't say whether a text is worth reading. It can only say which of us wrote it.

<div data-at="setup"></div>

## The setup

We started with six posts I wrote myself in the state they were in before any AI touched them. Claude then wrote its own version of each one on the same six topics. We cut all of the texts into passages of about a hundred words and asked each model who wrote them. Every model was tested on a topic it had never seen so it couldn't win by learning that thermals mean Jaap.

We compared six models from very simple to fairly sophisticated:

1. **Counting commas.** If there are too many then it was the robot.
2. **Burrows's Delta.** A method scholars have used since 2002 to settle who wrote an old play. It compares how often each writer uses the 150 most common words.
3. **Grammar and rhythm.** A small model with 174 measurements that cover words like *the* and *some* as well as punctuation and sentence length.
4. **Runs of three characters.** The text is chopped into pieces of three characters and the model looks at the 2000 most common ones.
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

The style network wins with 133 of 136 passages right. The meaning network is barely better than a coin flip. That makes sense: we wrote about the same topics so meaning doesn't give either of us away. The surprise is that second place goes to counting commas.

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

<div data-at="outside"></div>

## Outside the lab

Six topics isn't much evidence so we also tried two posts that no model had trained on. [CCC wings are dumb](https://github.com/southriverai/southriverblog/blob/main/style-detector/data/test/ccc-wings-are-dumb.md) was written by Claude. The style network catches 33 of its 43 passages and the comma counter catches 38. [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas) was also written by Claude but there it was trying to sound like me and the style network catches only 5 of 13. The best model in the lab turns out to be easy to fool with a disguise.

There are also tools that promise to make a text sound less like AI. We rewrote the CCC post with the rules of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) and it didn't help. The style network caught 35 of 43 passages before the rewrite and 36 of 45 after it.

<div data-at="caution"></div>

## A word of caution

These models have only ever met two writers and they will always pick one of them. I gave them the opening chapters of *Alice in Wonderland* and the comma counter attributed every single passage to AI. Lewis Carroll died in 1898 so he has a decent alibi.

Other AI detectors probably share this problem. They recognize a style and somewhere there's a human who simply writes that way.

<div data-at="versions"></div>

## Six versions of this post

This post was also written by Claude. It was written six times with the same facts and you can flip between the versions with the bar at the bottom. Here's how many passages of each version the models call AI:

<div data-at="versions-start"></div>

| AI passages by model | 1 | 2 | 3 | 4 | 5 | 6 |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| Claude at full slop | 7/7 | 4/7 | 7/7 | 6/7 | 2/7 | 7/7 |
| Claude without instructions | 7/7 | 5/7 | 7/7 | 7/7 | 3/7 | 6/7 |
| Claude after the STE80 Humanizer | 3/7 | 5/7 | 5/7 | 3/7 | 1/7 | 2/7 |
| Claude with the commas taken out | 0/7 | 5/7 | 3/7 | 2/7 | 2/7 | 3/7 |
| Claude pretending to be Jaap | 0/7 | 4/7 | 0/7 | 0/7 | 1/7 | 0/7 |
| Claude as Jaap, with typos | 0/7 | 3/7 | 0/7 | 0/7 | 1/7 | 0/7 |

<div data-at="versions-end"></div>

This time the humanizer did help and the style network catches only 2 of its 7 passages. Taking out the commas works about as well. What works best is imitating me because then four of the six models don't catch a single passage. To be fair Claude knew exactly what they were looking for.

<div data-at="match"></div>

## Can Claude learn to be me?

At this point I had a machine that writes like me and a machine that catches it so the obvious next step was to let them compete. In machine learning this idea is called a GAN. In a real one both sides learn. Here Claude only saw its scores and tried again while the detector was retrained on all of the fakes after every round. Both sides also got a pile of my old essays. Those will stay private because some of them are terrible.

Claude wrote ten passages per round. In the first round the detector caught none of them because it had never seen Claude imitate anyone. Claude then tried being boring and being chatty and even making typos. By round five all ten were caught and rewriting them didn't help.

For the final exam we used a jury of four models and Claude wrote twelve new passages without seeing any scores. The jury caught all twelve. It also accused me in 7 of 122 passages that I did write myself so it isn't ready for court. And it has only practiced on one forger so someone else imitating me might still get through.

</div>

<div class="version" data-version="full-slob" data-order="5" data-name="Claude as Jaap, with typos" data-note="Model 6 calls 0 of 7 passages AI" hidden>

## Why is slop so hard to read?

AI does not know what is important. If you ask it what to check before a flight it tells you to check the weather and your equipment and your clothing and your physical condition but the weather can kill you and the wrong jacket just makes you cold. According to AI it all matters soooo much and nothing gets left out so you have to do al the sorting yourself and that is tiring

My own posts have other problems, they have typos and sentences that run on for half a paragraph and at least one plastic back that should of been a bag. So there is slop on this blog and there is also a slob and i asked Claude who wrote the slop to build a detector that can tell the two of us apart. That is a bit like asking the fox to design the lock on the henhouse but it did come back with something that works. It cant tell you if a text is worth reading only wich of us wrote it.

<div data-at="setup"></div>

## How to catch a robot

We took six posts I wrote myself as they where before any AI was allowed to touch them and Claude wrote its own version of the same six topics and then we cut everything into passages of about a hundred words and asked a model who wrote which. A model is always tested on a topic it has not seen before because otherwise it just learns that the word thermal means Jaap which is true but not very intresting.

There is more then one way to do this so we lined up six models from very stupid to very clever:

1. **Counting commas.** To many and it was the robot
2. **Burrows's Delta.** Scholars have used this one since 2002 to find out who really wrote some old play and it compares how often you use the 150 most common words
3. **Grammar and rhythm.** A small model with 174 measurements of things like *the* and *some* and the lenght of your sentences
4. **Runs of three characters.** Chop the text into pieces of three characters and look at the 2000 most common ones
5. **Meaning embeddings.** A neural network that turns a passage into 384 numbers that describe what its about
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

The style network won and gets 133 out of 136 passages right. The network that knows what everything means is barely better then a coin but we both wrote about the same six things so I suppose there was not much for it to find. What I find more painfull for the field of machine learning is that counting commas comes second.

<div data-at="chart-start"></div>

<figure class="bars" role="img" aria-label="Commas per 100 words. Jaap, six posts 2.1, Claude imitating Jaap 4.4, Claude, the same six topics 5.7, CCC wings are dumb 6.0.">
<figcaption>Commas per 100 words</figcaption>
<div class="me">Jaap, six posts<span><i style="width:29.9%"></i>2.1</span></div>
<div>Claude imitating Jaap<span><i style="width:62.8%"></i>4.4</span></div>
<div>Claude, the same six topics<span><i style="width:82.0%"></i>5.7</span></div>
<div>CCC wings are dumb<span><i style="width:86.1%"></i>6.0</span></div>
</figure>

<div data-at="chart-end"></div>

I use about two commas per hundred words and Claude uses almost six and it especially likes to put one right before *and* or *or* which it does ten times as often as me.

<div data-at="outside"></div>

## Out of the lab

Six topics is not a lot so we also tried two posts that none of the models had trained on. [CCC wings are dumb](https://github.com/southriverai/southriverblog/blob/main/style-detector/data/test/ccc-wings-are-dumb.md) was written by Claude and the style network catches 33 of its 43 passages and the comma counter gets 38. [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas) was also written by Claude but there it was trying to sound like me and the style network only catches 5 out of 13 so the best model in the lab is easy to fool with a fake mustache.

There are also tools that should make a text sound less like AI so we rewrote the CCC post with the rules of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) and the style network went from 35 out of 43 passages to 36 out of 45. Great succes!

<div data-at="caution"></div>

## Alice in Wonderland was written by a robot

Before you run of to accuse your colleagues you should know that these models have only ever met two writers and will always pick one of us. I gave them the opening chapters of *Alice in Wonderland* and according to the comma counter every single passage was written by AI. Lewis Carroll died in 1898 so he has a decent alibi.

I suspect other AI detectors have the same problem, they look for a style and somewhere there is some poor human that just writes like that.

<div data-at="versions"></div>

## Six versions of this post

This post was also written by Claude and it did so six times with the same facts and you can flip between them with the bar at the bottom. This is how many passages of each version the models call AI:

<div data-at="versions-start"></div>

| AI passages by model | 1 | 2 | 3 | 4 | 5 | 6 |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| Claude at full slop | 7/7 | 4/7 | 7/7 | 6/7 | 2/7 | 7/7 |
| Claude without instructions | 7/7 | 5/7 | 7/7 | 7/7 | 3/7 | 6/7 |
| Claude after the STE80 Humanizer | 3/7 | 5/7 | 5/7 | 3/7 | 1/7 | 2/7 |
| Claude with the commas taken out | 0/7 | 5/7 | 3/7 | 2/7 | 2/7 | 3/7 |
| Claude pretending to be Jaap | 0/7 | 4/7 | 0/7 | 0/7 | 1/7 | 0/7 |
| Claude as Jaap, with typos | 0/7 | 3/7 | 0/7 | 0/7 | 1/7 | 0/7 |

<div data-at="versions-end"></div>

This time the humanizer did help and the style network only catches 2 of its 7 passages and taking out the commas works about as well. But what realy works is pretending to be me because then four of the six models dont catch a single passage but to be fair Claude knew exactly what they where looking for.

<div data-at="match"></div>

## Can Claude learn to be me?

So now I had a machine that writes like me and a machine that catches it and the obvious thing to do is let them fight. In machine learning this is called a GAN and in a real one both sides learn but here Claude only got to see its scores and try again while the detector was trained again on all the fakes after every round. Both of them also got a pile of my old essays which you dont get to read because some of them are terrible.

Claude wrote ten passages per round and in the first round the detector caught none of them which was a bit embarassing but it had never seen Claude do an impression before. Claude then tried being boring and being chatty and at some point even typos (like these). By round five all ten where caught and rewriting them did not help.

For the final exam we used a jury of four models and Claude wrote twelve new passages without seeing any scores and the jury caught all twelve. It also accused me in 7 out of 122 passages that I really did write myself so perhaps dont use it in court. And it has only practiced on one forger so somebody else pretending to be me may still get away with it

</div>

<link rel="stylesheet" href="/style-detector/versions.css">
<script type="module" src="/style-detector/versions.js"></script>

## Try it yourself

Paste a text of a few hundred words or pick one below and model 3 will say who it sounds like. It runs in your own browser and the text does not go anywhere.

<div id="style-detector"><p><em>The box to paste your text in appears here on the blog.</em></p></div>
<link rel="stylesheet" href="/style-detector/tool.css">
<script type="module" src="/style-detector/tool.js"></script>

## The code

The code of all 6 models, the texts they were tested on and the results are [on GitHub](https://github.com/southriverai/southriverblog/tree/main/style-detector). The old essays are private, so for the last chapter there is only [the code and the scores](https://github.com/southriverai/southriverblog/tree/main/style-detector/jury).
