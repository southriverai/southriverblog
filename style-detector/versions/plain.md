# Let's talk about slop

Some of the posts on this blog are mine, and some were written by an AI. You can usually tell which is which. Mine arrived with typos, sentences that ran on for half a paragraph, and at least one "plastic back" that was meant to be a bag. The AI posts arrived clean. So this blog has a slob and it has slop, and I wanted to know whether a machine could tell them apart.

I asked Claude, the AI in question, to build a detector for its own writing. It's a little like asking the fox to design the lock on the henhouse, but the result works, and what it learned along the way was more interesting than I expected.

{{at:setup}}

## The setup

We started with six posts I wrote myself, in the state they were in before any AI touched them. Claude then wrote its own version of each one, on the same six topics. We cut all of the texts into passages of about a hundred words and asked each model a simple question: who wrote this? Every model was tested on a topic it had never seen, from either of us, so it couldn't win by learning that thermals mean Jaap.

Then we lined up six models, from very simple to fairly sophisticated:

1. **Counting commas.** If there are too many, it was the robot.
2. **Burrows's Delta.** A classic method from 2002, used by scholars to settle who wrote an old play. It compares how often each writer uses the 150 most common words.
3. **Grammar and rhythm.** A small trained model with 174 measurements, covering words like *the* and *some*, punctuation, and sentence length.
4. **Runs of three characters.** The text is chopped into fragments of three letters, and the model trains on the 2,000 most common ones.
5. **Meaning embeddings.** A neural network turns each passage into 384 numbers that describe what it's about.
6. **Style embeddings.** A similar network called StyleDistance, but trained to ignore the topic and capture only how something is written.

{{at:results}}

## The results

{{models}}

Two things stand out. The first is that the meaning model is barely better than a coin flip, which makes sense: we wrote about the same topics, so meaning is exactly the thing that doesn't give us away. The second is that counting commas beats four of the five more advanced methods.

{{chart}}

I use about two commas per hundred words, and Claude uses almost six. It's especially fond of a comma right before *and* or *or*, which it uses ten times as often as I do.

Only the style network does better, with 133 of 136 passages right. Six topics isn't a lot of evidence, but that lead holds up when the topics are redrawn at random.

{{at:outside}}

## Out in the wild

The lab is one thing, and real posts are another. [CCC wings are dumb](/posts/ccc-wings-are-dumb) was written by Claude and never used for training. The style network catches 33 of its 43 passages, while the comma counter catches 38. [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas) was also written by Claude, but this time it was trying to sound like me. There, the style network catches only 5 of 13, and the grammar model catches 11.

In other words, the best model in the lab is the easiest one to fool with a disguise.

A humanizer, on the other hand, didn't help at all. The CCC post was once rewritten with the rules of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer), which exist to make text read less like AI. The style network caught 35 of 43 passages before the rewrite and 36 of 45 after it.

{{at:versions}}

## Six versions of this post

This post was also written by Claude. In fact, it was written six times, with the same facts and a different setting each time. Here's how many passages of each version the models call AI:

{{versions}}

The pattern is clear. The humanizer fools the comma counter, but the style network still catches all of it. Taking out the commas helps a little more. The versions that imitate me are the ones that get away, although Claude had an advantage there, because by then it knew what the models were looking for.

{{at:caution}}

## A word of caution

These models know exactly two writers, and they will always pick one of them. I gave them the opening chapters of *Alice in Wonderland*, and the comma counter declared every single passage to be AI. Lewis Carroll died in 1898, so he has a decent alibi. He just liked commas.

That's worth remembering for every AI detector. It doesn't detect AI; it detects a style, and somewhere there's a human who writes that way.

The experiment isn't perfectly clean, either. The Claude texts used for training were written by the same Claude that built the detector, after it had read my posts. The code, the texts, and all of the results are [in this blog's repository](https://github.com/southriverai/southriverblog/tree/main/style-detector).

{{box}}
