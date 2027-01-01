# Let's talk about slop

## Why is slop so hard to read?

AI does not know what is important. Ask it what to check before a flight and it tells you to check the weather and your equipment and your clothing and your physical condition. But the weather can kill you and the wrong jacket just makes you cold. According to AI it all matters soooo much and nothing gets left out so you have to do the sorting yourself and that is tiring.

My own posts have another problem. They have sentences that run on for half a paragraph because I could not be bothered to end them. So there is slop on this blog and there is also a slob. I asked Claude, who wrote the slop, to build a detector that can tell the two of us apart. That is a bit like asking the fox to design the lock on the henhouse but it did come back with something that works. It can't tell you if a text is worth reading, only which of us wrote it.

There are two kinds of machine in this story. A **generator** writes a text and a **detector** guesses who wrote it. We have four generators and three detectors.

{{at:setup}}

## How to catch a robot

We took six posts I wrote myself as they were before any AI was allowed to touch them, with only the typos fixed, and Claude wrote its own version of the same six topics. Then we cut everything into passages of about a hundred words and asked a detector who wrote which. A detector is always tested on a topic it has not seen before because otherwise it just learns that the word thermal means Jaap.

There is more than one way to do this so we lined up three detectors from very stupid to very clever:

1. **Counting commas.** Too many and it was the robot.
2. **Meaning embeddings.** A neural network that turns a passage into 384 numbers that describe what it is about.
3. **Style embeddings.** A similar network called StyleDistance that was trained to ignore what you say and only look at how you say it.

{{at:results}}

## Who won?

{{models}}

The style detector won and gets 132 out of 135 passages right. The meaning detector knows what everything is about and is barely better than a coin but we both wrote about the same six things so I suppose there was not much for it to find. What I find more painful for the field of machine learning is that counting commas comes second.

{{chart}}

I use about two commas per hundred words and Claude uses almost six. It especially likes to put one right before *and* or *or* which it does ten times as often as I do.

{{at:caution}}

## Alice in Wonderland was written by a robot

Before you run off to accuse your colleagues you should know that these detectors have only ever met two writers and will always pick one of us. I gave them the opening chapters of *Alice in Wonderland* and according to the comma detector every single passage was written by AI. Lewis Carroll died in 1898 so he has a decent alibi.

I suspect other AI detectors have the same problem. They look for a style and somewhere there is some poor human who just writes like that.

{{at:versions}}

## Four versions of this post

Claude also wrote this post. It did so with four generators that all got the same facts and you can flip between them with the bar at the bottom. This is how many passages by each generator the detectors call AI:

{{versions}}

One generator uses the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) which is a set of rules that should make a text sound less like AI. It does fool the comma detector but the style detector still catches 3 of its 4 passages. What really works is the generator that pretends to be me because then the style detector only catches 1 of the 5 passages and the other two catch nothing. To be fair Claude knew exactly what they were looking for.

{{at:match}}

## Can Claude learn to be me?

So now I had a generator that writes like me and a detector that catches it and the obvious thing to do is let them fight. In the first round the generator fooled the detector every single time. But the detector got to learn from every fake and by round five it caught all ten of them. The detector also accused me in 12 out of 122 passages that I really did write myself so perhaps don't use it in court.
