# Let's talk about slop

## Why slop is hard to read

AI doesn't know what is important. Ask it what to check before a flight and it will list the weather and your equipment and your clothing and your physical condition in exactly the same tone. But the weather can kill you and the wrong jacket only makes you cold. When everything matters equally and nothing is left out the reader has to do the sorting. That's tiring.

My own posts have different problems. There are typos and sentences that run on for half a paragraph and at least one "plastic back" that was meant to be a bag. So this blog has slop and it also has a slob. Claude wrote the slop and I asked it to build a detector that could tell us apart. It's a little like asking the fox to design the lock on the henhouse but the result works. It can't say whether a text is worth reading. It can only say which of us wrote it.

{{at:setup}}

## The setup

We started with six posts I wrote myself in the state they were in before any AI touched them. Claude then wrote its own version of each one on the same six topics. We cut all of the texts into passages of about a hundred words and asked each model who wrote them. Every model was tested on a topic it had never seen so it couldn't win by learning that thermals mean Jaap.

We compared six models from very simple to fairly sophisticated:

1. **Counting commas.** If there are too many then it was the robot.
2. **Burrows's Delta.** A method scholars have used since 2002 to settle who wrote an old play. It compares how often each writer uses the 150 most common words.
3. **Grammar and rhythm.** A small model with 174 measurements that cover words like *the* and *some* as well as punctuation and sentence length.
4. **Runs of three characters.** The text is chopped into pieces of three characters and the model looks at the 2000 most common ones.
5. **Meaning embeddings.** A neural network turns each passage into 384 numbers that describe what it's about.
6. **Style embeddings.** A similar network called StyleDistance that was trained to ignore the topic and capture only how something is written.

{{at:results}}

## The results

{{models}}

The style network wins with 133 of 136 passages right. The meaning network is barely better than a coin flip. That makes sense: we wrote about the same topics so meaning doesn't give either of us away. The surprise is that second place goes to counting commas.

{{chart}}

I use about two commas per hundred words and Claude uses almost six. It's especially fond of a comma right before *and* or *or* which it uses ten times as often as I do.

{{at:outside}}

## Outside the lab

Six topics isn't much evidence so we also tried two posts that no model had trained on. [CCC wings are dumb](https://github.com/southriverai/southriverblog/blob/main/style-detector/data/test/ccc-wings-are-dumb.md) was written by Claude. The style network catches 33 of its 43 passages and the comma counter catches 38. [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas) was also written by Claude but there it was trying to sound like me and the style network catches only 5 of 13. The best model in the lab turns out to be easy to fool with a disguise.

There are also tools that promise to make a text sound less like AI. We rewrote the CCC post with the rules of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) and it didn't help. The style network caught 35 of 43 passages before the rewrite and 36 of 45 after it.

{{at:caution}}

## A word of caution

These models have only ever met two writers and they will always pick one of them. I gave them the opening chapters of *Alice in Wonderland* and the comma counter attributed every single passage to AI. Lewis Carroll died in 1898 so he has a decent alibi.

Other AI detectors probably share this problem. They recognize a style and somewhere there's a human who simply writes that way.

{{at:versions}}

## Six versions of this post

This post was also written by Claude. It was written six times with the same facts and you can flip between the versions with the bar at the bottom. Here's how many passages of each version the models call AI:

{{versions}}

This time the humanizer did help and the style network catches only 2 of its 7 passages. Taking out the commas works about as well. What works best is imitating me because then four of the six models don't catch a single passage. To be fair Claude knew exactly what they were looking for.

{{at:match}}

## Can Claude learn to be me?

At this point I had a machine that writes like me and a machine that catches it so the obvious next step was to let them compete. In machine learning this idea is called a GAN. In a real one both sides learn. Here Claude only saw its scores and tried again while the detector was retrained on all of the fakes after every round. Both sides also got a pile of my old essays. Those will stay private because some of them are terrible.

Claude wrote ten passages per round. In the first round the detector caught none of them because it had never seen Claude imitate anyone. Claude then tried being boring and being chatty and even making typos. By round five all ten were caught and rewriting them didn't help.

For the final exam we used a jury of four models and Claude wrote twelve new passages without seeing any scores. The jury caught all twelve. It also accused me in 7 of 122 passages that I did write myself so it isn't ready for court. And it has only practiced on one forger so someone else imitating me might still get through.
