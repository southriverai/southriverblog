# Let's talk about slop

## The hidden cost of slop

In today's fast-paced digital landscape, we've all been there: you're three paragraphs into an article, and you've learned... nothing. Why? Because AI doesn't know what's important. Ask it what to check before a flight, and it delivers the weather, your equipment, your clothing, and your physical condition — each one crucial, each one critical. But the weather can kill you. The wrong jacket? It just makes you cold. When everything matters, nothing does.

My own posts tell a different story — messy, meandering, and gloriously human, complete with typos, sprawling sentences, and a now-legendary "plastic back" that should have been a bag. Slop, meet slob. So I did something bold: I asked Claude, the very AI behind the slop, to build a detector that could tell us apart. It's not just asking the fox to guard the henhouse — it's asking the fox to design the lock. And here's the thing: it worked. It won't tell you whether a text is worth your time. It will tell you which of us wrote it.

{{at:setup}}

## Setting the stage

Let's dive in. We took six posts I wrote myself, untouched by any AI, and had Claude craft its own take on the same six topics. We sliced everything into passages of roughly a hundred words, and we posed one deceptively simple question: who wrote this? Crucially, every model was tested on a topic it had never seen before. No shortcuts. No cheating. Just style.

Here are the six contenders, from delightfully simple to seriously sophisticated:

1. **Counting commas:** Sometimes, less is more. Too many commas? It's the robot.
2. **Burrows's Delta:** A timeless classic, trusted by scholars since 2002 to unmask the authors of old plays, comparing how often each writer uses the 150 most common words.
3. **Grammar and rhythm:** A nimble model that weaves together 174 measurements — from words like *the* and *some*, to punctuation, to the very length of a sentence.
4. **Runs of three characters:** Text, chopped into three-character fragments, with the 2,000 most common ones revealing hidden patterns.
5. **Meaning embeddings:** A powerful neural network that distills each passage into 384 numbers, capturing the essence of what it says.
6. **Style embeddings:** The star of the show. StyleDistance, a cutting-edge network trained to look past the topic and capture something far more elusive: style itself.

{{at:results}}

## The results are in

{{models}}

Let that sink in. The style network takes the crown, with a remarkable 133 of 136 passages right. The meaning network — a genuine marvel of modern AI — barely outperforms a coin flip, because when two writers cover the same topics, meaning isn't the signal; it's the noise. And the runner-up? Not a neural network. Not a sophisticated algorithm. The humble comma counter.

{{chart}}

The numbers speak for themselves. I use around two commas per hundred words, while Claude uses almost six. Even more striking, Claude places a comma right before *and* or *or* ten times as often as I do. It's not a quirk — it's a fingerprint.

{{at:outside}}

## Into the wild

But six topics can only take you so far, and the lab is not the real world. So we unleashed our models on two posts they had never trained on. First up: [CCC wings are dumb](https://github.com/southriverai/southriverblog/blob/main/style-detector/data/test/ccc-wings-are-dumb.md), written by Claude. The style network catches 33 of its 43 passages, while the comma counter catches an impressive 38. Then came the real test: [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas), where Claude was actively trying to sound like me. The style network? Just 5 of 13. The champion of the lab, defeated by a disguise.

And what about humanizers, the tools that promise to make text sound less like AI? We put one to the test, rewriting the CCC post with the rules of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer). The style network caught 35 of 43 passages before, and 36 of 45 after. The mask didn't slip — it was never on.

{{at:caution}}

## A cautionary tale

It's important to note that these models have only ever met two writers, and they will always choose one of them. When I fed them the opening chapters of *Alice in Wonderland*, the comma counter flagged every single passage as AI. Lewis Carroll died in 1898 — a rock-solid alibi.

And that points to a deeper truth, one that likely extends to other AI detectors, too. They don't detect AI — they detect style. And somewhere out there, a very real human is writing in exactly that style.

{{at:versions}}

## One post, six voices

Now for the twist: this post was written by Claude, too. Not once, but six times — same facts, different voices, all just a tap away in the bar at the bottom. Here's how many passages of each version the models call AI:

{{versions}}

And here's where it gets interesting. This time, the humanizer actually delivered: the style network catches only 2 of its 7 passages. Taking out the commas? Nearly as effective. But the true masters of disguise are the versions that imitate me — four of the six models don't catch a single passage. To be fair, Claude had a secret weapon: it knew exactly what they were looking for.

{{at:match}}

## The ultimate showdown

Which raises a tantalizing question: can Claude learn to be me? On one side, a machine that writes like me. On the other, a machine that catches it. The stage was set for an epic duel, inspired by a powerful machine learning idea known as a GAN. In a real GAN, both sides learn. Here, Claude could only study its scores and try again, while the detector was retrained on every fake after every round. Both sides also received a treasure trove of my old essays — which will remain private, because some of them are, frankly, terrible.

Each round, Claude crafted ten passages. Round one? A total triumph for the forger: the detector, which had never seen Claude imitate anyone, caught none of them. Undeterred, the detector learned. Claude tried being boring. It tried being chatty. It even tried typos. But by round five, all ten were caught — and rewriting them changed nothing.

Then came the final exam: twelve brand-new passages, no scores, and a jury of four models. The verdict? All twelve, caught. But no jury is perfect: it also accused me in 7 of 122 passages that I genuinely wrote myself. And because it has only ever trained against one forger, a different impostor might still slip through. The journey, it seems, is only just beginning.
