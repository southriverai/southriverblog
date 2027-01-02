# Let's talk about slop

*Written by Claude, in four versions. Flip between them with the bar at the bottom. [Code and results](https://github.com/southriverai/southriverblog/tree/main/style-detector).*

<div class="version" data-version="jaap" data-order="3" data-name="Claude pretending to be Jaap" data-note="The style detector calls 1 of 5 passages AI">

## Why is slop so hard to read?

AI does not know what is important. Ask it what to check before a flight and it tells you to check the weather and your equipment and your clothing and your physical condition. But the weather can kill you and the wrong jacket just makes you cold. According to AI it all matters soooo much and nothing gets left out so you have to do the sorting yourself and that is tiring.

My own posts have another problem. They have sentences that run on for half a paragraph because I could not be bothered to end them. So there is slop on this blog and there is also a slob. I asked Claude, who wrote the slop, to build a detector that can tell the two of us apart. That is a bit like asking the fox to design the lock on the henhouse but it did come back with something that works. It can't tell you if a text is worth reading, only which of us wrote it.

There are two kinds of machine in this story. A **generator** writes a text and a **detector** guesses who wrote it. We have four generators and four detectors.

<div data-at="setup"></div>

## How to catch a robot

We took six posts I wrote myself as they were before any AI was allowed to touch them, with only the typos fixed, and Claude wrote its own version of the same six topics. Then we cut everything into passages of about a hundred words and asked a detector who wrote which. A detector is always tested on a topic it has not seen before because otherwise it just learns that the word thermal means Jaap.

There is more than one way to do this so we lined up four detectors from very stupid to very clever:

1. **Counting commas.** Too many and it was the robot.
2. **Meaning embeddings.** A neural network that turns a passage into 384 numbers that describe what it is about.
3. **Style embeddings.** A similar network called StyleDistance that was trained to ignore what you say and only look at how you say it.
4. **Style embeddings plus imitations.** The same network again but this detector has also practiced on texts in which Claude pretends to be me.

<div data-at="results"></div>

## Who won?

<div data-at="models-start"></div>

| Detector | Jaap's passages right | Claude's passages right | Average |
| :---- | :---- | :---- | :---- |
| 1. Counting commas | 94 of 105 | 26 of 30 | 88% |
| 2. Meaning embeddings | 63 of 105 | 20 of 30 | 63% |
| 3. Style embeddings | 102 of 105 | 30 of 30 | **99%** |
| 4. Style embeddings plus imitations | 102 of 105 | 29 of 30 | 97% |

<div data-at="models-end"></div>

The style detector won and gets 132 out of 135 passages right. The meaning detector knows what everything is about and is barely better than a coin but we both wrote about the same six things so I suppose there was not much for it to find. What I find more painful for the field of machine learning is that it loses to counting commas.

<div data-at="chart-start"></div>

<figure class="bars" role="img" aria-label="Commas per 100 words. Jaap, six posts 2.1, Claude, the same six topics 5.7.">
<style>.bars{margin:28px 0;font:15px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}.bars figcaption{font-weight:600;margin-bottom:12px}.bars div{display:grid;grid-template-columns:minmax(0,210px) minmax(0,1fr);gap:4px 14px;align-items:center;margin-bottom:10px}.bars span{display:flex;align-items:center;gap:8px}.bars i{height:18px;border-radius:0 4px 4px 0;background:#f47230}.bars .me i{background:#257de0}@media(max-width:560px){.bars div{grid-template-columns:minmax(0,1fr)}}</style>
<figcaption>Commas per 100 words</figcaption>
<div class="me">Jaap, six posts<span><i style="width:29.9%"></i>2.1</span></div>
<div>Claude, the same six topics<span><i style="width:82.0%"></i>5.7</span></div>
</figure>

<div data-at="chart-end"></div>

I use about two commas per hundred words and Claude uses almost six. It especially likes to put one right before *and* or *or* which it does ten times as often as I do.

<div data-at="caution"></div>

## Alice in Wonderland was written by a robot

Before you run off to accuse your colleagues you should know that these detectors have only ever met two writers and will always pick one of us. I gave them the opening chapters of *Alice in Wonderland* and according to the comma detector every single passage was written by AI. Lewis Carroll died in 1898 so he has a decent alibi.

I suspect other AI detectors have the same problem. They look for a style and somewhere there is some poor human who just writes like that.

<div data-at="versions"></div>

## Four versions of this post

Claude also wrote this post. It did so with four generators that all got the same facts and you can flip between them with the bar at the bottom. This is how many passages by each generator the detectors call AI:

<div data-at="versions-start"></div>

| Generator | Comma | Meaning | Style | Imitation |
| :---- | :---- | :---- | :---- | :---- |
| Claude at full slop | 6/6 | 1/6 | 6/6 | 6/6 |
| Claude without instructions | 5/5 | 1/5 | 5/5 | 4/5 |
| Claude after the STE80 Humanizer | 1/5 | 0/5 | 3/5 | 3/5 |
| Claude pretending to be Jaap | 0/5 | 0/5 | 1/5 | 3/5 |

<div data-at="versions-end"></div>

One generator uses the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) which is a set of rules that should make a text sound less like AI. It does fool the comma detector but the style detector still catches 3 of its 5 passages. What really works is the generator that pretends to be me because then the style detector only catches 1 of the 5 passages. The imitation detector catches 3 of them. To be fair Claude knew exactly what they were looking for.

<div data-at="match"></div>

## Can Claude learn to be me?

So now I had a generator that writes like me and a style detector that fell for it and the obvious thing to do is let them fight. Claude wrote twelve more texts pretending to be me and we used those to train the imitation detector. On topics it had never seen it catches 22 out of 32 fake passages and the style detector only catches 3. Both of them also accused me in 3 out of 105 passages that I really did write myself. A third of the fakes still gets through so perhaps don't use it in court.

</div>

<div class="version" data-version="full-slop" data-order="0" data-name="Claude at full slop" data-note="The style detector calls 6 of 6 passages AI" hidden>

## The hidden cost of slop

In today's fast-paced digital landscape, we've all been there: you're three paragraphs into an article, and you've learned... nothing. Why? Because AI doesn't know what's important. Ask it what to check before a flight, and it delivers the weather, your equipment, your clothing, and your physical condition — each one crucial, each one critical. But the weather can kill you. The wrong jacket? It just makes you cold. When everything matters, nothing does.

My own posts tell a different story — messy, meandering, and gloriously human, with sprawling sentences that run on for half a paragraph because ending them was simply too much effort. Slop, meet slob. So I did something bold: I asked Claude, the very AI behind the slop, to build a detector that could tell us apart. It's not just asking the fox to guard the henhouse — it's asking the fox to design the lock. And here's the thing: it worked. It won't tell you whether a text is worth your time. It will tell you which of us wrote it.

Every great story needs two sides, and this one is no exception: the **generators**, which write the text, and the **detectors**, which guess who wrote it. Four generators. Four detectors. One burning question.

<div data-at="setup"></div>

## Setting the stage

Let's dive in. We took six posts I wrote myself, untouched by any AI and with only the typos fixed, and had Claude craft its own take on the same six topics. We sliced everything into passages of roughly a hundred words, and we posed one deceptively simple question: who wrote this? Crucially, every detector was tested on a topic it had never seen before. No shortcuts. No cheating. Just style.

Here are the four detectors, from delightfully simple to seriously sophisticated:

1. **Counting commas:** Sometimes, less is more. Too many commas? It's the robot.
2. **Meaning embeddings:** A powerful neural network that distills each passage into 384 numbers, capturing the essence of what it says.
3. **Style embeddings:** The star of the show. StyleDistance, a cutting-edge network trained to look past the topic and capture something far more elusive: style itself.
4. **Style embeddings plus imitations:** The secret agent. The same powerful network, but battle-hardened on texts in which Claude pretends to be me.

<div data-at="results"></div>

## The results are in

<div data-at="models-start"></div>

| Detector | Jaap's passages right | Claude's passages right | Average |
| :---- | :---- | :---- | :---- |
| 1. Counting commas | 94 of 105 | 26 of 30 | 88% |
| 2. Meaning embeddings | 63 of 105 | 20 of 30 | 63% |
| 3. Style embeddings | 102 of 105 | 30 of 30 | **99%** |
| 4. Style embeddings plus imitations | 102 of 105 | 29 of 30 | 97% |

<div data-at="models-end"></div>

Let that sink in. The style detector takes the crown, with a remarkable 132 of 135 passages right. The meaning detector — a genuine marvel of modern AI — barely outperforms a coin flip, because when two writers cover the same topics, meaning isn't the signal; it's the noise. And what beats it? Not a bigger network. Not a more sophisticated algorithm. The humble comma detector.

<div data-at="chart-start"></div>

<figure class="bars" role="img" aria-label="Commas per 100 words. Jaap, six posts 2.1, Claude, the same six topics 5.7.">
<figcaption>Commas per 100 words</figcaption>
<div class="me">Jaap, six posts<span><i style="width:29.9%"></i>2.1</span></div>
<div>Claude, the same six topics<span><i style="width:82.0%"></i>5.7</span></div>
</figure>

<div data-at="chart-end"></div>

The numbers speak for themselves. I use around two commas per hundred words, while Claude uses almost six. Even more striking, Claude places a comma right before *and* or *or* ten times as often as I do. It's not a quirk — it's a fingerprint.

<div data-at="caution"></div>

## A cautionary tale

It's important to note that these detectors have only ever met two writers, and they will always choose one of them. When I fed them the opening chapters of *Alice in Wonderland*, the comma detector flagged every single passage as AI. Lewis Carroll died in 1898 — a rock-solid alibi.

And that points to a deeper truth, one that likely extends to other AI detectors, too. They don't detect AI — they detect style. And somewhere out there, a very real human is writing in exactly that style.

<div data-at="versions"></div>

## One post, four voices

Now for the twist: this post was written by Claude, too. Not by one generator, but by four — same facts, different voices, all just a tap away in the bar at the bottom. Here's how many passages by each generator the detectors call AI:

<div data-at="versions-start"></div>

| Generator | Comma | Meaning | Style | Imitation |
| :---- | :---- | :---- | :---- | :---- |
| Claude at full slop | 6/6 | 1/6 | 6/6 | 6/6 |
| Claude without instructions | 5/5 | 1/5 | 5/5 | 4/5 |
| Claude after the STE80 Humanizer | 1/5 | 0/5 | 3/5 | 3/5 |
| Claude pretending to be Jaap | 0/5 | 0/5 | 1/5 | 3/5 |

<div data-at="versions-end"></div>

And here's where it gets interesting. One generator harnesses the power of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer), a set of rules that promises to make text sound less like AI. It sails right past the comma detector. The style detector? Not so easily fooled: it still catches 3 of its 5 passages. But the true master of disguise is the generator that imitates me — the style detector catches just 1 of its 5 passages, while the imitation detector catches 3. To be fair, Claude had a secret weapon: it knew exactly what they were looking for.

<div data-at="match"></div>

## The ultimate showdown

Which raises a tantalizing question: can Claude learn to be me? On one side, a generator that writes like me. On the other, a style detector that fell for it — hook, line, and sinker. So we raised the stakes: Claude crafted twelve more imitations, and we trained the imitation detector on every one. The result? On topics it had never seen, it catches 22 of 32 imitated passages, while the style detector catches a mere 3. Impressive, but not perfect: each of them also accused me in 3 of 105 passages that I genuinely wrote myself, and about a third of the imitations still slip through the net. The courtroom, it seems, will have to wait.

</div>

<div class="version" data-version="plain" data-order="1" data-name="Claude without instructions" data-note="The style detector calls 5 of 5 passages AI" hidden>

## Why slop is hard to read

AI doesn't know what is important. Ask it what to check before a flight, and it will list the weather, your equipment, your clothing, and your physical condition, all in the same tone. But the weather can kill you, and the wrong jacket only makes you cold. When everything matters equally and nothing is left out, the reader has to do the sorting, and that's tiring.

My own posts have a different problem: sentences that run on for half a paragraph, because I couldn't be bothered to end them. So this blog has slop, and it also has a slob. I asked Claude, who wrote the slop, to build a detector that could tell us apart. It's a little like asking the fox to design the lock on the henhouse, but the result works. It can't say whether a text is worth reading, only which of us wrote it.

Two kinds of machine appear in this post. A **generator** writes a text, and a **detector** guesses who wrote it. There are four generators and four detectors.

<div data-at="setup"></div>

## The setup

We started with six posts I wrote myself, in the state they were in before any AI touched them, with only the typos fixed. Claude then wrote its own version of each one, on the same six topics. We cut all of the texts into passages of about a hundred words and asked each detector who wrote them. Every detector was tested on a topic it had never seen, so it couldn't win by learning that thermals mean Jaap.

We compared four detectors, from very simple to fairly sophisticated:

1. **Counting commas.** If there are too many, it was the robot.
2. **Meaning embeddings.** A neural network turns each passage into 384 numbers that describe what it's about.
3. **Style embeddings.** A similar network called StyleDistance, trained to ignore the topic and capture only how something is written.
4. **Style embeddings plus imitations.** The same network, but this detector has also trained on texts in which Claude imitates me.

<div data-at="results"></div>

## The results

<div data-at="models-start"></div>

| Detector | Jaap's passages right | Claude's passages right | Average |
| :---- | :---- | :---- | :---- |
| 1. Counting commas | 94 of 105 | 26 of 30 | 88% |
| 2. Meaning embeddings | 63 of 105 | 20 of 30 | 63% |
| 3. Style embeddings | 102 of 105 | 30 of 30 | **99%** |
| 4. Style embeddings plus imitations | 102 of 105 | 29 of 30 | 97% |

<div data-at="models-end"></div>

The style detector wins, with 132 of 135 passages right. The meaning detector is barely better than a coin flip, which makes sense: we wrote about the same topics, so meaning doesn't give either of us away. The surprise is that it loses to counting commas.

<div data-at="chart-start"></div>

<figure class="bars" role="img" aria-label="Commas per 100 words. Jaap, six posts 2.1, Claude, the same six topics 5.7.">
<figcaption>Commas per 100 words</figcaption>
<div class="me">Jaap, six posts<span><i style="width:29.9%"></i>2.1</span></div>
<div>Claude, the same six topics<span><i style="width:82.0%"></i>5.7</span></div>
</figure>

<div data-at="chart-end"></div>

I use about two commas per hundred words, and Claude uses almost six. It's especially fond of a comma right before *and* or *or*, which it uses ten times as often as I do.

<div data-at="caution"></div>

## A word of caution

These detectors have only ever met two writers, and they will always pick one of them. I gave them the opening chapters of *Alice in Wonderland*, and the comma detector attributed every single passage to AI. Lewis Carroll died in 1898, so he has a decent alibi.

Other AI detectors probably share this problem. They recognize a style, and somewhere there's a human who simply writes that way.

<div data-at="versions"></div>

## Four versions of this post

This post was also written by Claude. Four generators each wrote it with the same facts, and you can flip between the versions with the bar at the bottom. Here's how many passages by each generator the detectors call AI:

<div data-at="versions-start"></div>

| Generator | Comma | Meaning | Style | Imitation |
| :---- | :---- | :---- | :---- | :---- |
| Claude at full slop | 6/6 | 1/6 | 6/6 | 6/6 |
| Claude without instructions | 5/5 | 1/5 | 5/5 | 4/5 |
| Claude after the STE80 Humanizer | 1/5 | 0/5 | 3/5 | 3/5 |
| Claude pretending to be Jaap | 0/5 | 0/5 | 1/5 | 3/5 |

<div data-at="versions-end"></div>

One generator uses the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer), a set of rules that should make a text sound less like AI. It fools the comma detector, but the style detector still catches 3 of its 5 passages. What works best is the generator that imitates me, because then the style detector catches only 1 of the 5 passages. The imitation detector catches 3 of them. To be fair, Claude knew exactly what they were looking for.

<div data-at="match"></div>

## Can Claude learn to be me?

At this point I had a generator that writes like me and a style detector that fell for it, so the obvious next step was to let them compete. Claude wrote twelve more texts imitating me, and we trained the imitation detector on those. On topics it had never seen, it catches 22 of 32 imitated passages, where the style detector catches 3. Each of them also accused me in 3 of 105 passages that I did write myself. About a third of the imitations still get through, so it isn't ready for court.

</div>

<div class="version" data-version="humanizer" data-order="2" data-name="Claude after the STE80 Humanizer" data-note="The style detector calls 3 of 5 passages AI" hidden>

## Why slop is hard to read

AI does not know what is important. Ask it what to check before a flight. It tells you to check the weather, your equipment, your clothing and your physical condition. But the weather can kill you, and the wrong jacket only makes you cold. AI gives everything the same importance and leaves nothing out. The reader must then find the important parts, and that is tiring.

My own posts have a different problem. Some sentences are half a paragraph long, because I was too lazy to end them. So this blog has slop, and it also has a slob. Claude wrote the slop. I asked Claude to build a detector that can tell the two of us apart. That is like asking the fox to design the lock on the henhouse, but the detector works. It cannot tell you if a text is worth reading. It can only tell you which of us wrote it.

This post uses two words for two different things. A generator writes a text. A detector guesses who wrote a text. There are four generators and four detectors.

<div data-at="setup"></div>

## How the test works

We took six posts that I wrote myself. We used the versions from before any AI changed them, and we fixed only the typos. Claude wrote its own post on each of the six topics. We cut all the texts into passages of about a hundred words. Then we asked each detector who wrote each passage. We always tested a detector on a topic that it had not seen before.

We compared four detectors. The simplest is first:

1. Counting commas. A text with too many commas is by the robot.
2. Meaning embeddings. A neural network turns each passage into 384 numbers that describe its meaning.
3. Style embeddings. This network is called StyleDistance. Its makers trained it to ignore the topic and to look only at the style.
4. Style embeddings plus imitations. This detector uses the same network. It also trained on texts in which Claude imitates me.

<div data-at="results"></div>

## Which detector won

<div data-at="models-start"></div>

| Detector | Jaap's passages right | Claude's passages right | Average |
| :---- | :---- | :---- | :---- |
| 1. Counting commas | 94 of 105 | 26 of 30 | 88% |
| 2. Meaning embeddings | 63 of 105 | 20 of 30 | 63% |
| 3. Style embeddings | 102 of 105 | 30 of 30 | **99%** |
| 4. Style embeddings plus imitations | 102 of 105 | 29 of 30 | 97% |

<div data-at="models-end"></div>

The style detector won. It gets 132 of 135 passages right. The meaning detector is only a little better than a coin. Claude and I wrote about the same topics, so the meaning does not show who the writer is. The comma detector did better than the meaning detector.

<div data-at="chart-start"></div>

<figure class="bars" role="img" aria-label="Commas per 100 words. Jaap, six posts 2.1, Claude, the same six topics 5.7.">
<figcaption>Commas per 100 words</figcaption>
<div class="me">Jaap, six posts<span><i style="width:29.9%"></i>2.1</span></div>
<div>Claude, the same six topics<span><i style="width:82.0%"></i>5.7</span></div>
</figure>

<div data-at="chart-end"></div>

I use about two commas per hundred words. Claude uses almost six. Claude also puts a comma before *and* or *or* ten times as often as I do.

<div data-at="caution"></div>

## What a detector cannot do

These detectors know only two writers, and they always choose one of them. I gave them the first chapters of *Alice in Wonderland*. The comma detector said that AI wrote every passage. Lewis Carroll died in 1898, so he has a good alibi.

Other AI detectors probably have the same problem. They look for a style, and some humans write in that style.

<div data-at="versions"></div>

## Four versions of this post

Claude also wrote this post. It used four generators, and each got the same facts. Use the bar at the bottom to change the version. This is how many passages by each generator the detectors call AI:

<div data-at="versions-start"></div>

| Generator | Comma | Meaning | Style | Imitation |
| :---- | :---- | :---- | :---- | :---- |
| Claude at full slop | 6/6 | 1/6 | 6/6 | 6/6 |
| Claude without instructions | 5/5 | 1/5 | 5/5 | 4/5 |
| Claude after the STE80 Humanizer | 1/5 | 0/5 | 3/5 | 3/5 |
| Claude pretending to be Jaap | 0/5 | 0/5 | 1/5 | 3/5 |

<div data-at="versions-end"></div>

One generator uses the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer). This is a set of rules to make a text sound less like AI. The rules fool the comma detector. But the style detector still catches 3 of the 5 passages. The generator that imitates me does better. The style detector catches only 1 of its 5 passages. The imitation detector catches 3. But Claude knew what the detectors look for.

<div data-at="match"></div>

## Can Claude learn to write like me?

I now had a generator that writes like me and a style detector that did not catch it. The next step was a contest between them. Claude wrote twelve more texts that imitate me. We used them to train the imitation detector. Then we tested it on topics that it had not seen. It catches 22 of 32 imitated passages. The style detector catches 3. Each of the two detectors also said that AI wrote 3 of 105 passages that I wrote myself. The imitation detector misses a third of the imitations. Do not use it in court.

</div>

<div class="version" data-version="jaap-2" data-order="4" data-name="Claude pretending to be Jaap, second try" data-note="The style detector calls 0 of 6 passages AI" data-admin data-nosnippet hidden>

## Why slop is so tiring to read

The main problem with text written by AI is that the AI doesn't know what is important. For example: ask one what to check before a flight and you get a list with the weather, your equipment, your clothing and your physical condition. All of them are presented as equally important. The weather can kill you while the wrong jacket just makes you cold. Since nothing has been left out the sorting is now the job of the reader and after a few paragraphs of sorting that gets tiring.

Now my own posts are not exactly a pleasure cruise either. They contain sentences that go on for half a paragraph because I could not be bothered to end them. This means the blog currently has both slop and a slob. The slop was written by Claude and I asked Claude to build a detector that can tell the two of us apart. Although this is a bit like having the fox design the lock on the henhouse the thing does work. Note that it only says who wrote a text. Whether the text is worth reading is a different question and the detector has no answer to it.

Before we go on there are two words you will need. A **generator** writes a text and a **detector** guesses who wrote it. We ended up with six generators and four detectors.

<div data-at="setup"></div>

## Six topics and two writers

To test a detector you need texts of which you already know the writer. We took six of my posts from before any AI had touched them and fixed only the typos. Claude then wrote its own posts on the same six topics. All of this was cut up into passages of about a hundred words and for every passage the detector has to answer a single question: who wrote it?

If you train a detector on a post about paragliding and then test it on that same subject it can simply learn that thermals mean Jaap. That would give a great score and a useless detector. Therefore each detector is tested on a topic it had not seen before.

These are the four detectors, starting with the simplest:

1. **Counting commas**: count the commas in a passage. Too many means it was written by a robot.
2. **Meaning embeddings**: a neural network turns the passage into 384 numbers that describe what it is about.
3. **Style embeddings**: a similar network called StyleDistance that was trained to ignore the topic of a text and look at the style instead.
4. **Style embeddings plus imitations**: the same network as the previous one but this detector was also trained on texts in which Claude imitates me.

<div data-at="results"></div>

## Who won

<div data-at="models-start"></div>

| Detector | Jaap's passages right | Claude's passages right | Average |
| :---- | :---- | :---- | :---- |
| 1. Counting commas | 94 of 105 | 26 of 30 | 88% |
| 2. Meaning embeddings | 63 of 105 | 20 of 30 | 63% |
| 3. Style embeddings | 102 of 105 | 30 of 30 | **99%** |
| 4. Style embeddings plus imitations | 102 of 105 | 29 of 30 | 97% |

<div data-at="models-end"></div>

The style detector wins with 132 out of 135 passages right. The meaning detector on the other hand does barely better than flipping a coin. In hindsight there is a decent reason for that. Claude and I wrote about the same topics, so 384 numbers describing the topic of a passage contain very little about the person or machine behind it. What I had not expected is that counting commas beats the meaning detector. An entire neural network loses here to something you can do with a pencil.

<div data-at="chart-start"></div>

<figure class="bars" role="img" aria-label="Commas per 100 words. Jaap, six posts 2.1, Claude, the same six topics 5.7.">
<figcaption>Commas per 100 words</figcaption>
<div class="me">Jaap, six posts<span><i style="width:29.9%"></i>2.1</span></div>
<div>Claude, the same six topics<span><i style="width:82.0%"></i>5.7</span></div>
</figure>

<div data-at="chart-end"></div>

If you look at the amount of commas the difference is rather large. I use about two per hundred words and Claude uses almost six. The comma directly before an *and* or an *or* is the most typical one. Claude puts one there ten times as often as I do.

<div data-at="caution"></div>

## Lewis Carroll is not a robot

There is an important caveat to these results. The detectors know exactly two writers and they always pick one of them, even when the text was written by somebody else entirely. To see what happens then we gave the comma detector the opening chapters of *Alice in Wonderland*. It called every single passage AI. Lewis Carroll died in 1898 and as alibis go that is a decent one.

Other AI detectors probably have the same problem. What they look for is a style and somewhere there is a human who happens to write that way.

<div data-at="versions"></div>

## The same post six times

Claude wrote this post as well. In fact it wrote the post six times with six different generators that all got the same facts. Three of these generators imitate me. You can switch between the versions with the bar at the bottom of the page. The table below shows how many passages by each generator are called AI by the detectors.

<div data-at="versions-start"></div>

| Generator | Comma | Meaning | Style | Imitation |
| :---- | :---- | :---- | :---- | :---- |
| Claude at full slop | 6/6 | 1/6 | 6/6 | 6/6 |
| Claude without instructions | 5/5 | 1/5 | 5/5 | 4/5 |
| Claude after the STE80 Humanizer | 1/5 | 0/5 | 3/5 | 3/5 |
| Claude pretending to be Jaap | 0/5 | 0/5 | 1/5 | 3/5 |
| Claude pretending to be Jaap, second try | 0/6 | 1/6 | 0/6 | 4/6 |
| Claude pretending to be Jaap, third try | 0/5 | 0/5 | 0/5 | 0/5 |

<div data-at="versions-end"></div>

<div data-at="match"></div>

## Can Claude learn to be me?

At this point we had a generator that writes like me and a style detector that fell for it. The obvious next step is to let the two compete. Claude wrote twelve more imitations and the imitation detector (number four on the list) was trained on those. On topics it had not seen before it catches 22 of the 32 imitated passages. The style detector only catches 3 of them. Both also accused me of being Claude in 3 of the 105 passages that I did write myself. With a third of the imitations still getting through I would not take this detector to court just yet.

Then it was the generator's turn again. We built a second imitator that gets to read more of my posts, together with passages that I had rewritten. It is also told what gave the first one away: the word "and" everywhere, hardly any commas and short tidy paragraphs. Both imitators then wrote about three new subjects. Of the 25 passages by the first imitator the imitation detector catches 11. For the second imitator that number drops to 5 out of 33.

</div>

<div class="version" data-version="jaap-3" data-order="5" data-name="Claude pretending to be Jaap, third try" data-note="The style detector calls 0 of 5 passages AI" data-admin data-nosnippet hidden>

## What makes slop so tiring

The biggest problem with AI writing is that an AI has no idea what is important. Ask for the things you should check on a flying day and you will be presented with a list: weather, equipment, clothing and physical condition, all given equal weight. Bad weather can kill you while the wrong jacket makes you cold. Since the writer has not made a selection all of the sorting is left to the reader and after a few paragraphs of that most people are exhausted.

Now my own writing is not exactly considerate either. Some of my sentences take up half a paragraph because I could not be bothered to end them, so at the moment this blog contains slop as well as a slob. Claude is responsible for the slop and I asked Claude to build a detector that can tell the two of us apart. Having a fox design the lock on your henhouse has some obvious downsides but in this case it works. Keep in mind that all these detectors can say is who wrote a text. Are any of these texts worth reading? They have no opinion on that.

Some terminology. A **generator** writes a text and a **detector** guesses who wrote it. We have six generators and four detectors.

<div data-at="setup"></div>

## How to test a detector

Testing a detector requires texts of which we already know the writer. I have six older posts that were written when no AI was involved yet, and apart from some corrected typos those are still as they were. Claude then wrote its own posts on these six topics. We cut all of them into passages of about a hundred words and for each passage the detector has to decide which of us is responsible.

An important caveat is that topics give away a lot. If a detector can train on part of a paragliding post and is then tested on the rest it will learn that “thermals” mean Jaap, and will get excellent scores without learning much about writing. To prevent this our detectors are always tested on a topic that was kept out of their training.

These are the four detectors, in order of increasing sophistication:

1. **Counting commas**: too many commas in a passage means robot.
2. **Meaning embeddings**: a neural network that reduces a passage to 384 numbers describing what it is about.
3. **Style embeddings**: a similar network called StyleDistance, trained to ignore the topic and look at style.
4. **Style embeddings plus imitations**: the network of number three, but this detector is also trained on texts where Claude is imitating me.

<div data-at="results"></div>

## Who won

<div data-at="models-start"></div>

| Detector | Jaap's passages right | Claude's passages right | Average |
| :---- | :---- | :---- | :---- |
| 1. Counting commas | 94 of 105 | 26 of 30 | 88% |
| 2. Meaning embeddings | 63 of 105 | 20 of 30 | 63% |
| 3. Style embeddings | 102 of 105 | 30 of 30 | **99%** |
| 4. Style embeddings plus imitations | 102 of 105 | 29 of 30 | 97% |

<div data-at="models-end"></div>

With 132 out of 135 passages right the style detector is the clear winner. Meaning embeddings on the other hand are barely better than flipping a coin. Given the setup that makes sense, we wrote about identical topics so a description of the topic says very little about the writer. A bit more embarrassing for modern technology is that the meaning detector also loses to counting commas.

<div data-at="chart-start"></div>

<figure class="bars" role="img" aria-label="Commas per 100 words. Jaap, six posts 2.1, Claude, the same six topics 5.7.">
<figcaption>Commas per 100 words</figcaption>
<div class="me">Jaap, six posts<span><i style="width:29.9%"></i>2.1</span></div>
<div>Claude, the same six topics<span><i style="width:82.0%"></i>5.7</span></div>
</figure>

<div data-at="chart-end"></div>

How can something that simple work? Mostly because our habits are so far apart. I use about two commas per hundred words and Claude uses almost six. The most typical ones are directly in front of an *and* or an *or*, where the density of commas in Claude's texts is ten times that in mine.

<div data-at="caution"></div>

## Lewis Carroll, robot

All of these detectors live in a world with exactly two writers and will always pick one of them. To see what that means in practice we gave the comma detector the opening chapters of *Alice in Wonderland* and it labeled all of the passages as AI. Lewis Carroll died in 1898, which I would consider a decent alibi.

Other AI detectors are probably vulnerable to this as well. They look for a certain style and given the amount of people on this planet some of them will just happen to write that way.

<div data-at="versions"></div>

## Six versions of this post

This post was written by Claude as well, once with each of our generators and always from identical facts. Three of these generators are trying to be me. You can switch between the versions using the bar at the bottom of your screen, and the table below shows how many passages of each are considered AI by our detectors.

<div data-at="versions-start"></div>

| Generator | Comma | Meaning | Style | Imitation |
| :---- | :---- | :---- | :---- | :---- |
| Claude at full slop | 6/6 | 1/6 | 6/6 | 6/6 |
| Claude without instructions | 5/5 | 1/5 | 5/5 | 4/5 |
| Claude after the STE80 Humanizer | 1/5 | 0/5 | 3/5 | 3/5 |
| Claude pretending to be Jaap | 0/5 | 0/5 | 1/5 | 3/5 |
| Claude pretending to be Jaap, second try | 0/6 | 1/6 | 0/6 | 4/6 |
| Claude pretending to be Jaap, third try | 0/5 | 0/5 | 0/5 | 0/5 |

<div data-at="versions-end"></div>

<div data-at="match"></div>

## Can Claude learn to be me?

Once you have a generator that writes like me and a style detector that falls for it the logical next step is a competition between them. To give our detectors a better chance Claude wrote twelve more imitations and these were used to train the imitation detector, number four on the list. On topics it has never seen it catches 22 out of 32 imitated passages where the style detector catches 3. Their rate of false accusations is equal, out of the 105 passages I did write they each attributed 3 to Claude.

Still, about a third of the imitations get through. I would not want to see people convicted on that kind of evidence, or at least not while I am one of the suspects.

</div>

<link rel="stylesheet" href="/style-detector/versions.css">
<script type="module" src="/style-detector/versions.js"></script>

## The code

The code of these four detectors and the others we tried, the recipes of the generators, the texts the detectors were tested on and the results are [on GitHub](https://github.com/southriverai/southriverblog/tree/main/style-detector).
