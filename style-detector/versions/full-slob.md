# Let's talk about slop

Some of the posts on this blog where written by me and some by an AI. My own posts came with typos and sentences that run on for half a paragraph and at least one plastic back that should of been a bag while the AI posts had none of that. So there is a slob on this blog and there is slop on this blog and i wanted a machine that can tell the two apart. 

I asked Claude which is the AI in question to build a detector for its own writing. That is a bit like asking the fox to design the lock on the henhouse but it did come back with something that works.

{{at:setup}}

## How to catch a robot

The recipe is simple. Take six posts I wrote myself as they where before any AI was allowed to touch them and let Claude write its own version of the same six topics. Then you cut everything into passages of about a hundred words and ask a model who wrote which. A model is always tested on a topic it has never seen by either of us because otherwise it just learns that the word thermal means Jaap which is true but not very intresting.

There is more then one way to do this so we lined up six of them from very stupid to very clever:

1. **Counting commas.** To many and it was the robot  
2. **Burrows's Delta.** The classic from 2002 that scholars use to find out who really wrote some old play by comparing how often you use the 150 most common words  
3. **Grammar and rhythm.** A small trained model with 174 measurements of things like *the* and *some* and punctuation and the length of your sentences  
4. **Runs of three characters.** Chop the text into tiny pieces of three characters and train on the 2000 most common ones  
5. **Meaning embeddings.** A neural network that turns every passage into 384 numbers that describe what it is about  
6. **Style embeddings.** A similar network called StyleDistance that was trained to ignore what you say and only look at how you say it

{{at:results}}

## Who won?

{{models}}

The network that knows what everything means is barely better than a coin. If you think about it that makes sense since we both wrote about the same six things so the meaning is exactly the part that does not give us away. What I find more painfull for the field of machine learning is that counting commas beats four out of the five more advanced methods.

{{chart}}

I use about two of them per hundred words and Claude uses almost six and it especially likes to put one right before *and* or *or* which it does ten times as often as me.

Only the style network does better and gets 133 out of 136 passages right. Now lets be honest six topics is not a lot of data but if I redraw the topics at random the style network keeps it's lead.

{{at:outside}}

## Out of the lab

[CCC wings are dumb](/posts/ccc-wings-are-dumb) was written by Claude and none of the models trained on it. The style network catches 33 of its 43 passages and the comma counter 38. Then there is [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas) which Claude wrote while trying to sound like me and there the style network catches only 5 out of 13 while the grammar model still gets 11. So the best model in the lab is also the easiest one to fool with a fake mustache. 

You can also download a disguise. At some point the CCC post was rewritten with the rules of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) that should make a text read less like AI. The style network caught 35 out of 43 passages before the rewrite and 36 out of 45 after it. Great succes!

{{at:versions}}

## Six versions of this post

A small confesion. This post was also written by Claude and actually it was written six times with the same facts but a different setting every time. This is how many passages of each version the models call AI:

{{versions}}

The humanizer fools the comma counter but the style network still catches all of it and taking out the commas helps a little more. What really works is pretending to be me but to be fair Claude was cheating a bit because by then it knew exactly what the models where looking for.

{{at:caution}}

## Alice in Wonderland was written by a robot

Before you run of to accuse your colleagues there is a catch. These models know exactly two writers and will always pick one of us. I gave them the opening chapters of *Alice in Wonderland* and the comma counter says every single passage was written by AI. Lewis Carroll died in 1898 so he has a decent alibi he just liked commas.

That is something to keep in mind for every AI detector and not only for these. It never detects AI it detects a style and somewhere there is always some poor human that writes like that.

This is also not the cleanest experiment in the world. The Claude texts used for training where written by the same Claude that build the detector and it had read my posts by then. The code and all the texts and the results are [in the repository of this blog](https://github.com/southriverai/southriverblog/tree/main/style-detector).

{{box}}
