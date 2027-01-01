# Let's talk about slop

## Why slop is hard to read

AI doesn't know what is important. Ask it what to check before a flight, and it will list the weather, your equipment, your clothing, and your physical condition, all in the same tone. But the weather can kill you, and the wrong jacket only makes you cold. When everything matters equally and nothing is left out, the reader has to do the sorting, and that's tiring.

My own posts have a different problem: sentences that run on for half a paragraph, because I couldn't be bothered to end them. So this blog has slop, and it also has a slob. I asked Claude, who wrote the slop, to build a detector that could tell us apart. It's a little like asking the fox to design the lock on the henhouse, but the result works. It can't say whether a text is worth reading, only which of us wrote it.

Two kinds of machine appear in this post. A **generator** writes a text, and a **detector** guesses who wrote it. There are four generators and three detectors.

{{at:setup}}

## The setup

We started with six posts I wrote myself, in the state they were in before any AI touched them, with only the typos fixed. Claude then wrote its own version of each one, on the same six topics. We cut all of the texts into passages of about a hundred words and asked each detector who wrote them. Every detector was tested on a topic it had never seen, so it couldn't win by learning that thermals mean Jaap.

We compared three detectors, from very simple to fairly sophisticated:

1. **Counting commas.** If there are too many, it was the robot.
2. **Meaning embeddings.** A neural network turns each passage into 384 numbers that describe what it's about.
3. **Style embeddings.** A similar network called StyleDistance, trained to ignore the topic and capture only how something is written.

{{at:results}}

## The results

{{models}}

The style detector wins, with 132 of 135 passages right. The meaning detector is barely better than a coin flip, which makes sense: we wrote about the same topics, so meaning doesn't give either of us away. The surprise is second place, which goes to counting commas.

{{chart}}

I use about two commas per hundred words, and Claude uses almost six. It's especially fond of a comma right before *and* or *or*, which it uses ten times as often as I do.

{{at:caution}}

## A word of caution

These detectors have only ever met two writers, and they will always pick one of them. I gave them the opening chapters of *Alice in Wonderland*, and the comma detector attributed every single passage to AI. Lewis Carroll died in 1898, so he has a decent alibi.

Other AI detectors probably share this problem. They recognize a style, and somewhere there's a human who simply writes that way.

{{at:versions}}

## Four versions of this post

This post was also written by Claude. Four generators each wrote it with the same facts, and you can flip between the versions with the bar at the bottom. Here's how many passages by each generator the detectors call AI:

{{versions}}

One generator uses the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer), a set of rules that should make a text sound less like AI. It fools the comma detector, but the style detector still catches 3 of its 4 passages. What works best is the generator that imitates me, because then the style detector catches only 1 of the 5 passages and the other two catch none. To be fair, Claude knew exactly what they were looking for.

{{at:match}}

## Can Claude learn to be me?

At this point I had a generator that writes like me and a detector that catches it, so the obvious next step was to let them compete. In the first round, the generator fooled the detector every single time. But the detector learned from every fake, and by round five it caught all ten. The detector also accused me in 12 of 122 passages that I did write myself, so it isn't ready for court.
