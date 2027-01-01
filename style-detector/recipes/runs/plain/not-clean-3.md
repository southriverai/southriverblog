# Let's talk about slop

## Everything is equally important

AI doesn't know what is important. Ask it what to check before a flight and it lists the weather, your equipment, your clothing and your physical condition, all as equally important. But weather can kill you, and the wrong jacket just makes you cold.

Nothing is left out, so the reader has to do the sorting. That is what makes slop so tiring to read.

My own posts have different problems. They have typos, sentences that run on for half a paragraph, and once a "plastic back" that should have been a bag. So this blog has both slop and a slob.

Claude wrote the slop. I then asked Claude to build a detector that tells the two of us apart. That is a bit like asking the fox to design the lock on the henhouse, but it works. It only says who wrote a text, though, not whether the text is worth reading.

{{at:setup}}

## Six topics, two writers

We started with six posts I wrote before any AI touched them. Claude then wrote its own posts on the same six topics. We cut everything into passages of about a hundred words and asked one question about each passage: who wrote it?

Each model was tested on a topic it had not seen. Otherwise it could simply learn that thermals mean Jaap.

We tried three models, simplest first:

1. **Counting commas.** Too many commas means robot.
2. **Meaning embeddings.** A neural network turns each passage into 384 numbers that describe what it is about.
3. **Style embeddings.** A similar network, called StyleDistance, but trained to ignore the topic and look at the style.

{{at:results}}

## Commas beat meaning

{{models}}

The style network wins, with 133 of 136 passages right. The meaning network is barely better than flipping a coin. That makes sense, because Claude and I wrote about the same topics.

The surprise is second place, which goes to counting commas.

{{chart}}

I use about two commas per hundred words and Claude uses almost six. Claude also puts a comma before *and* or *or* ten times as often as I do.

{{at:outside}}

## Two posts the models never saw

Six topics is little evidence, so we also tried two posts that no model was trained on.

The first is [CCC wings are dumb](https://github.com/southriverai/southriverblog/blob/main/style-detector/data/test/ccc-wings-are-dumb.md), written by Claude. The style network catches 33 of its 43 passages and the comma counter catches 38.

The second is [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas), which Claude wrote while trying to sound like me. Here the style network catches only 5 of 13. So even the best model is easy to fool with a disguise.

There are also tools that make text sound less like AI. We rewrote the CCC post with the rules of one of them, the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer). It didn't help: the style network caught 35 of 43 passages before the rewrite and 36 of 45 after.

{{at:caution}}

## Lewis Carroll was not a robot

These models know two writers and always pick one of them. They cannot answer "somebody else".

We gave them the opening chapters of *Alice in Wonderland*, and the comma counter called every passage AI. Lewis Carroll died in 1898, which is a decent alibi.

Other AI detectors probably have the same problem. They look for a style, and some humans simply write that way.

{{at:versions}}

## You are reading one of six

Claude wrote this post too. In fact it wrote it six times, each time with the same facts. You can switch between the versions with the bar at the bottom.

This table shows how many passages of each version the models call AI:

{{versions}}

{{at:match}}

## Can Claude learn to be me?

We now had a machine that catches Claude. What if we also had a machine that writes like me, and let the two compete? The idea comes from machine learning, where it is called a GAN.

In a real GAN both sides learn. In ours, Claude only saw its scores and tried again, while the detector was retrained on all the fakes after every round. Both got a pile of my old essays to work from. Those stay private, because some of them are terrible.

Claude wrote ten passages per round. In round one none were caught, because the detector had never seen Claude imitate anyone. That did not last. Claude tried being boring, being chatty and adding typos, but by round five all ten were caught and rewriting didn't help.

Then came the final exam. Claude wrote twelve new passages without seeing any scores, for a jury of four models: the style network plus three that are not in the list above. The jury caught all twelve.

It also accused me. Of 122 passages that I really did write, the jury said 7 were not mine.

And this detector has only practiced on one forger. Someone else might still get through.
