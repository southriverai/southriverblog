# Let's talk about slop

## What makes slop so tiring

The biggest problem with AI writing is that the machine has no idea what is important. Ask one what you should check before a flight and it will present you with the weather, your equipment, your clothing and your physical condition as four equally important considerations. Bad weather can kill you and the wrong jacket makes you cold. Because everything has been included and nothing has been weighed all of the sorting is left to the reader, who was hoping the writer had done that.

Not that my own writing is a model of consideration. Some of my sentences take up half a paragraph because I could not be bothered to end them. So this blog now contains both slop and a slob, and since Claude wrote the slop I asked Claude to build a detector that can tell the two of us apart. Despite the obvious objections to having a fox design the lock on your henhouse it works. Keep in mind that all it can do is say who wrote a text. If any of it is worth reading is still up to you.

Some terminology. A **generator** writes a text and a **detector** guesses who wrote it. We have six of the first and four of the second.

{{at:setup}}

## Same topics, different writers

You can only test a detector on texts where the writer is already known. Six of my older posts are from before any AI touched them, and apart from fixing typos we left those as they are. Claude wrote its own posts on the same six topics. We then cut everything into passages of about a hundred words and for each of these the detector has to decide which of us is responsible.

Having the same topics on both sides is not enough though. If a detector can train on part of a paragliding post and is then tested on the rest of it, it will learn that thermals mean Jaap and get excellent scores without knowing anything about writing. Therefore we always test on a topic that was kept out of the training.

Our four detectors, in order of increasing sophistication:

1. **Counting commas**: too many commas in a passage means robot.
2. **Meaning embeddings**: a neural network that reduces a passage to 384 numbers describing what it is about.
3. **Style embeddings**: a similar network called StyleDistance, trained to ignore the topic and look at style instead.
4. **Style embeddings plus imitations**: the same network again, but this one has also been trained on texts where Claude is imitating me.

{{at:results}}

## Who won

{{models}}

With 132 out of 135 passages right the style detector is the clear winner. Meaning embeddings do barely better than a coin and if you think about how the test was built that makes sense: both of us wrote about the same topics so a description of the topic can't tell you much about the writer. Less flattering for modern technology is that the meaning detector also loses to counting commas, a method available to anybody with a pencil and some patience.

{{chart}}

The reason counting works at all is that our habits are so far apart. I use about two commas per hundred words and Claude needs almost six. Most typical are the ones directly in front of an *and* or an *or*, where Claude puts a comma ten times as often as I do.

{{at:caution}}

## Lewis Carroll, robot

All of these detectors live in a world with exactly two writers and will always pick one of them, no matter who you show them. When we gave the comma detector the opening chapters of *Alice in Wonderland* it labeled every single passage as AI. Lewis Carroll died in 1898 which I would consider a decent alibi.

Other AI detectors probably suffer from the same weakness. They are looking for a certain style and among the billions of people on this planet some just happen to write that way.

{{at:versions}}

## Six versions of this post

Claude wrote this post too, once with every generator we have and always from the same facts. Three of those generators are trying to be me. You can switch between all of the versions with the bar at the bottom of your screen, and the table has the amount of passages that each detector believes to be AI.

{{versions}}

{{at:match}}

## Can Claude learn to be me?

Once you have a generator that writes like me and a style detector that falls for it the obvious thing to do is to have them compete. To give the detector a better chance Claude wrote twelve more imitations and we used those to train the imitation detector, the fourth one on our list. On topics it has never seen this one catches 22 out of 32 imitated passages where the style detector only gets 3. Both of them also accused me of being Claude in 3 of the 105 passages I did write, so the extra training did not make it any more paranoid.

That still means a third of the imitations get through, and I would not want to see anybody convicted on that kind of evidence.
