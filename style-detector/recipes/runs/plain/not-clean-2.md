# Let's talk about slop

## Everything is equally important

AI doesn't know what is important. Ask it what to check before a flight and it will list the weather, your equipment, your clothing and your physical condition, all as if they matter equally. They don't. The weather can kill you. The wrong jacket makes you cold.

Nothing is left out of a list like that, so the reader has to do the sorting. That is tiring, and it is what makes slop hard to read.

My own posts have different problems. They have typos, sentences that run on for half a paragraph, and once a "plastic back" that should have been a bag. So this blog has both slop and a slob.

Claude wrote the slop. I then asked Claude to build a detector that tells the two of us apart. That is a bit like asking the fox to design the lock on the henhouse, but it works. Keep in mind that it only says who wrote a text, not whether the text is worth reading.

{{at:setup}}

## Same topics, two writers

We started with six posts I wrote before any AI touched them. Claude then wrote its own posts on the same six topics. We cut everything into passages of about a hundred words, and for each passage the question is simple: who wrote it?

Each model is tested on a topic it has not seen before. Otherwise it could just learn that thermals mean Jaap.

We tried three models, simplest first:

1. **Counting commas.** Too many commas means robot.
2. **Meaning embeddings.** A neural network turns each passage into 384 numbers that describe what it is about.
3. **Style embeddings.** A similar network, called StyleDistance, that was trained to ignore the topic and look at the style.

{{at:results}}

## The comma counter comes second

{{models}}

The style network wins, with 133 of 136 passages right. The meaning network is barely better than flipping a coin. That makes sense, because we both wrote about the same topics, so what a passage is about tells you nothing about who wrote it.

The surprise is second place, which goes to counting commas.

{{chart}}

I use about two commas per hundred words. Claude uses almost six. The comma before *and* or *or* is even more telling: Claude puts one there ten times as often as I do.

{{at:outside}}

## Two posts the models never saw

Six topics is little evidence, so we also tried two posts that no model had trained on.

The first is [CCC wings are dumb](https://github.com/southriverai/southriverblog/blob/main/style-detector/data/test/ccc-wings-are-dumb.md), written by Claude. The style network catches 33 of its 43 passages and the comma counter catches 38.

The second is [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas), written by Claude while trying to sound like me. Here the style network catches only 5 of 13. So our best model is easy to fool with a disguise.

There are also tools that make a text sound less like AI. We rewrote the CCC post with the rules of one of them, the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer). It didn't help. The style network caught 35 of 43 passages before the rewrite and 36 of 45 after it.

{{at:caution}}

## Lewis Carroll was not a robot

Our models know exactly two writers, and they always pick one of them. Give them a text by somebody else and they will still say it was Claude or me.

We tried the opening chapters of *Alice in Wonderland*. The comma counter calls every single passage AI. Lewis Carroll died in 1898, which is a decent alibi.

Other AI detectors probably have the same problem. They look for a style, and some humans simply write that way.

{{at:versions}}

## This post is slop too

Claude wrote this post as well. It did so six times, each time with the same facts, and you can switch between the versions with the bar at the bottom. The table shows how many passages of each version the models call AI.

{{versions}}

{{at:match}}

## Can Claude learn to be me?

If you have a machine that writes like me and a machine that catches it, you can let them compete. The idea comes from machine learning, where it is called a GAN. In a real GAN both sides learn. In our version Claude only saw its scores and tried again, while the detector was retrained on all the fakes after every round.

Both sides got a pile of my old essays to work with. Those stay private, because some of them are terrible.

Claude wrote ten passages per round. In round one none of them were caught, because the detector had never seen Claude imitate anyone. That didn't last. Claude tried being boring, it tried being chatty and it tried adding typos. By round five all ten passages were caught, and rewriting them didn't help.

Then came the final exam. Claude wrote twelve new passages without seeing any scores, and a jury of four models judged them: the style network plus three that are not in the list above. All twelve were caught.

The jury was not perfect, though. It also accused me in 7 of 122 passages that I really did write. And it has only ever practiced on one forger, so someone else might still get through.
