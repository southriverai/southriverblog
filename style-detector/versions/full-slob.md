# Let's talk about slop

## Why is slop so hard to read?

AI does not know what is important. If you ask it what to check before a flight it tells you to check the weather and your equipment and your clothing and your physical condition but the weather can kill you and the wrong jacket just makes you cold. According to AI it all matters soooo much and nothing gets left out so you have to do al the sorting yourself and that is tiring

My own posts have other problems, they have typos and sentences that run on for half a paragraph and at least one plastic back that should of been a bag. So there is slop on this blog and there is also a slob and i asked Claude who wrote the slop to build a detector that can tell the two of us apart. That is a bit like asking the fox to design the lock on the henhouse but it did come back with something that works. It cant tell you if a text is worth reading only wich of us wrote it.

{{at:setup}}

## How to catch a robot

We took six posts I wrote myself as they where before any AI was allowed to touch them and Claude wrote its own version of the same six topics and then we cut everything into passages of about a hundred words and asked a model who wrote which. A model is always tested on a topic it has not seen before because otherwise it just learns that the word thermal means Jaap which is true but not very intresting.

There is more then one way to do this so we lined up six models from very stupid to very clever:

1. **Counting commas.** To many and it was the robot
2. **Burrows's Delta.** Scholars have used this one since 2002 to find out who really wrote some old play and it compares how often you use the 150 most common words
3. **Grammar and rhythm.** A small model with 174 measurements of things like *the* and *some* and the lenght of your sentences
4. **Runs of three characters.** Chop the text into pieces of three characters and look at the 2000 most common ones
5. **Meaning embeddings.** A neural network that turns a passage into 384 numbers that describe what its about
6. **Style embeddings.** A similar network called StyleDistance that was trained to ignore what you say and only look at how you say it

{{at:results}}

## Who won?

{{models}}

The style network won and gets 133 out of 136 passages right. The network that knows what everything means is barely better then a coin but we both wrote about the same six things so I suppose there was not much for it to find. What I find more painfull for the field of machine learning is that counting commas comes second.

{{chart}}

I use about two commas per hundred words and Claude uses almost six and it especially likes to put one right before *and* or *or* which it does ten times as often as me.

{{at:outside}}

## Out of the lab

Six topics is not a lot so we also tried two posts that none of the models had trained on. [CCC wings are dumb](https://github.com/southriverai/southriverblog/blob/main/style-detector/data/test/ccc-wings-are-dumb.md) was written by Claude and the style network catches 33 of its 43 passages and the comma counter gets 38. [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas) was also written by Claude but there it was trying to sound like me and the style network only catches 5 out of 13 so the best model in the lab is easy to fool with a fake mustache.

There are also tools that should make a text sound less like AI so we rewrote the CCC post with the rules of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) and the style network went from 35 out of 43 passages to 36 out of 45. Great succes!

{{at:caution}}

## Alice in Wonderland was written by a robot

Before you run of to accuse your colleagues you should know that these models have only ever met two writers and will always pick one of us. I gave them the opening chapters of *Alice in Wonderland* and according to the comma counter every single passage was written by AI. Lewis Carroll died in 1898 so he has a decent alibi.

I suspect other AI detectors have the same problem, they look for a style and somewhere there is some poor human that just writes like that.

{{at:versions}}

## Six versions of this post

This post was also written by Claude and it did so six times with the same facts and you can flip between them with the bar at the bottom. This is how many passages of each version the models call AI:

{{versions}}

This time the humanizer did help and the style network only catches 2 of its 7 passages and taking out the commas works about as well. But what realy works is pretending to be me because then four of the six models dont catch a single passage but to be fair Claude knew exactly what they where looking for.

{{at:match}}

## Can Claude learn to be me?

So now I had a machine that writes like me and a machine that catches it and the obvious thing to do is let them fight. In machine learning this is called a GAN and in a real one both sides learn but here Claude only got to see its scores and try again while the detector was trained again on all the fakes after every round. Both of them also got a pile of my old essays which you dont get to read because some of them are terrible.

Claude wrote ten passages per round and in the first round the detector caught none of them which was a bit embarassing but it had never seen Claude do an impression before. Claude then tried being boring and being chatty and at some point even typos (like these). By round five all ten where caught and rewriting them did not help.

For the final exam we used a jury of four models and Claude wrote twelve new passages without seeing any scores and the jury caught all twelve. It also accused me in 7 out of 122 passages that I really did write myself so perhaps dont use it in court. And it has only practiced on one forger so somebody else pretending to be me may still get away with it
