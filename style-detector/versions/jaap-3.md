# Let's talk about slop

## What makes slop so tiring

The biggest problem with AI writing is that an AI has no idea what is important. Ask for the things you should check on a flying day and you will be presented with a list: weather, equipment, clothing and physical condition, all given equal weight. Bad weather can kill you while the wrong jacket makes you cold. Since the writer has not made a selection all of the sorting is left to the reader and after a few paragraphs of that most people are exhausted.

Now my own writing is not exactly considerate either. Some of my sentences take up half a paragraph because I could not be bothered to end them, so at the moment this blog contains slop as well as a slob. Claude is responsible for the slop and I asked Claude to build a detector that can tell the two of us apart. Having a fox design the lock on your henhouse has some obvious downsides but in this case it works. Keep in mind that all these detectors can say is who wrote a text. Are any of these texts worth reading? They have no opinion on that.

Some terminology. A **generator** writes a text and a **detector** guesses who wrote it. We have six generators and four detectors.

{{at:setup}}

## How to test a detector

Testing a detector requires texts of which we already know the writer. I have six older posts that were written when no AI was involved yet, and apart from some corrected typos those are still as they were. Claude then wrote its own posts on these six topics. We cut all of them into passages of about a hundred words and for each passage the detector has to decide which of us is responsible.

An important caveat is that topics give away a lot. If a detector can train on part of a paragliding post and is then tested on the rest it will learn that “thermals” mean Jaap, and will get excellent scores without learning much about writing. To prevent this our detectors are always tested on a topic that was kept out of their training.

These are the four detectors, in order of increasing sophistication:

1. **Counting commas**: too many commas in a passage means robot.
2. **Meaning embeddings**: a neural network that reduces a passage to 384 numbers describing what it is about.
3. **Style embeddings**: a similar network called StyleDistance, trained to ignore the topic and look at style.
4. **Style embeddings plus imitations**: the network of number three, but this detector is also trained on texts where Claude is imitating me.

{{at:results}}

## Who won

{{models}}

With 132 out of 135 passages right the style detector is the clear winner. Meaning embeddings on the other hand are barely better than flipping a coin. Given the setup that makes sense, we wrote about identical topics so a description of the topic says very little about the writer. A bit more embarrassing for modern technology is that the meaning detector also loses to counting commas.

{{chart}}

How can something that simple work? Mostly because our habits are so far apart. I use about two commas per hundred words and Claude uses almost six. The most typical ones are directly in front of an *and* or an *or*, where the density of commas in Claude's texts is ten times that in mine.

{{at:caution}}

## Lewis Carroll, robot

All of these detectors live in a world with exactly two writers and will always pick one of them. To see what that means in practice we gave the comma detector the opening chapters of *Alice in Wonderland* and it labeled all of the passages as AI. Lewis Carroll died in 1898, which I would consider a decent alibi.

Other AI detectors are probably vulnerable to this as well. They look for a certain style and given the amount of people on this planet some of them will just happen to write that way.

{{at:versions}}

## Six versions of this post

This post was written by Claude as well, once with each of our generators and always from identical facts. Three of these generators are trying to be me. You can switch between the versions using the bar at the bottom of your screen, and the table below shows how many passages of each are considered AI by our detectors.

{{versions}}

{{at:match}}

## Can Claude learn to be me?

Once you have a generator that writes like me and a style detector that falls for it the logical next step is a competition between them. To give our detectors a better chance Claude wrote twelve more imitations and these were used to train the imitation detector, number four on the list. On topics it has never seen it catches 22 out of 32 imitated passages where the style detector catches 3. Their rate of false accusations is equal, out of the 105 passages I did write they each attributed 3 to Claude.

Still, about a third of the imitations get through. I would not want to see people convicted on that kind of evidence, or at least not while I am one of the suspects.
