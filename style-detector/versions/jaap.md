# Let's talk about slop

## Why is slop so hard to read?

AI does not know what is important. Ask it what to check before a flight and it tells you to check the weather and your equipment and your clothing and your physical condition. But the weather can kill you and the wrong jacket just makes you cold. According to AI it all matters soooo much and nothing gets left out so you have to do the sorting yourself and that is tiring.

My own posts have another problem. They have sentences that run on for half a paragraph because I could not be bothered to end them. So there is slop on this blog and there is also a slob. I asked Claude, who wrote the slop, to build a detector that can tell the two of us apart. That is a bit like asking the fox to design the lock on the henhouse but it did come back with something that works. It can't tell you if a text is worth reading, only which of us wrote it.

{{at:setup}}

## How to catch a robot

We took six posts I wrote myself as they were before any AI was allowed to touch them, with only the typos fixed, and Claude wrote its own version of the same six topics. Then we cut everything into passages of about a hundred words and asked a model who wrote which. A model is always tested on a topic it has not seen before because otherwise it just learns that the word thermal means Jaap.

There is more than one way to do this so we lined up three models from very stupid to very clever:

1. **Counting commas.** Too many and it was the robot.
2. **Meaning embeddings.** A neural network that turns a passage into 384 numbers that describe what it is about.
3. **Style embeddings.** A similar network called StyleDistance that was trained to ignore what you say and only look at how you say it.

{{at:results}}

## Who won?

{{models}}

The style network won and gets 132 out of 135 passages right. The network that knows what everything means is barely better than a coin but we both wrote about the same six things so I suppose there was not much for it to find. What I find more painful for the field of machine learning is that counting commas comes second.

{{chart}}

I use about two commas per hundred words and Claude uses almost six. It especially likes to put one right before *and* or *or* which it does ten times as often as I do.

{{at:caution}}

## Alice in Wonderland was written by a robot

Before you run off to accuse your colleagues you should know that these models have only ever met two writers and will always pick one of us. I gave them the opening chapters of *Alice in Wonderland* and according to the comma counter every single passage was written by AI. Lewis Carroll died in 1898 so he has a decent alibi.

I suspect other AI detectors have the same problem. They look for a style and somewhere there is some poor human who just writes like that.

{{at:versions}}

## Four versions of this post

This post was also written by Claude. It did so four times with the same facts and you can flip between them with the bar at the bottom. This is how many passages of each version the models call AI:

{{versions}}

The [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) is a set of rules that should make a text sound less like AI. It does fool the comma counter but the style network still catches 3 of its 4 passages. What really works is pretending to be me because then two of the three models don't catch a single passage. To be fair Claude knew exactly what they were looking for.

{{at:match}}

## Can Claude learn to be me?

So now I had a machine that writes like me and a machine that catches it and the obvious thing to do is let them fight. In the first round Claude fooled the detector every single time. But the detector got to learn from every fake and by round five it caught all ten of them. It also accused me in 12 out of 122 passages that I really did write myself so perhaps don't use it in court.
