# Let's talk about slop

## Why slop is hard to read

AI does not know what is important. Ask it what to check before a flight. It tells you to check the weather, your equipment, your clothing and your physical condition. But the weather can kill you, and the wrong jacket only makes you cold. AI gives everything the same importance and leaves nothing out. The reader must then find the important parts, and that is tiring.

My own posts have different problems. They have typos and very long sentences. In one of them, a plastic bag became a "plastic back". So this blog has slop, and it also has a slob. Claude wrote the slop. I asked Claude to build a detector that can tell the two of us apart. That is like asking the fox to design the lock on the henhouse, but the detector works. It cannot tell you if a text is worth reading. It can only tell you which of us wrote it.

{{at:setup}}

## How the test works

We took six posts that I wrote myself. We used the versions from before any AI changed them. Claude wrote its own post on each of the six topics. We cut all the texts into passages of about a hundred words. Then we asked each model who wrote each passage. We always tested a model on a topic that it had not seen before.

We compared six models. The simplest is first:

1. Counting commas. A text with too many commas is by the robot.
2. Burrows's Delta. Scholars have used this method since 2002 to find the author of an old play. It compares how often each writer uses the 150 most common words.
3. Grammar and rhythm. This is a small model with 174 measurements. It measures words such as *the* and *some*, punctuation and the length of sentences.
4. Runs of three characters. This model cuts the text into pieces of three characters. It looks at the 2,000 most common pieces.
5. Meaning embeddings. A neural network turns each passage into 384 numbers that describe its meaning.
6. Style embeddings. This network is called StyleDistance. Its makers trained it to ignore the topic and to look only at the style.

{{at:results}}

## Which model won

{{models}}

The style network won. It gets 133 of 136 passages right. The meaning network is only a little better than a coin. Claude and I wrote about the same topics, so the meaning does not show who the writer is. The comma counter came second.

{{chart}}

I use about two commas per hundred words. Claude uses almost six. Claude also puts a comma before *and* or *or* ten times as often as I do.

{{at:outside}}

## Posts from outside the test

Six topics is a small test. We also used two posts that no model had trained on. Claude wrote [CCC wings are dumb](https://github.com/southriverai/southriverblog/blob/main/style-detector/data/test/ccc-wings-are-dumb.md). The style network catches 33 of its 43 passages, and the comma counter catches 38. Claude also wrote [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas), but there it tried to sound like me. The style network catches only 5 of those 13 passages. A disguise can fool the model that won the test.

Some tools make a text sound less like AI. The [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) is a set of rules for this. We rewrote the CCC post with those rules, but they did not help. The style network caught 35 of 43 passages before the rewrite and 36 of 45 after it.

{{at:caution}}

## What a detector cannot do

These models know only two writers, and they always choose one of them. I gave them the first chapters of *Alice in Wonderland*. The comma counter said that AI wrote every passage. Lewis Carroll died in 1898, so he has a good alibi.

Other AI detectors probably have the same problem. They look for a style, and some humans write in that style.

{{at:versions}}

## Six versions of this post

Claude also wrote this post. It wrote the post six times, with the same facts each time. Use the bar at the bottom to change the version. This is how many passages of each version the models call AI:

{{versions}}

This time the humanizer helped. The style network catches only 2 of its 7 passages. The version without commas does about as well. The versions that imitate me do best. Four of the six models do not catch one passage of them. But Claude knew what the models look for.

{{at:match}}

## Can Claude learn to write like me?

I now had a machine that writes like me and a machine that catches it. The next step was a contest between them. In machine learning, this idea is called a GAN. In a real GAN, both sides learn. In our contest, Claude only saw its scores and tried again. We trained the detector again on all the fakes after each round. Both sides also got a set of my old essays. The essays stay private, because some of them are terrible.

Claude wrote ten passages in each round. In the first round, the detector caught none of them. It had not seen Claude imitate a person before. Claude then tried a boring style, a chatty style and typos. In round five, the detector caught all ten. Claude rewrote them, but the detector caught them again.

For the final exam, we used a jury of four models. Claude wrote twelve new passages and did not see any scores. The jury caught all twelve. The jury also made mistakes. It said that AI wrote 7 of 122 passages that I wrote myself. It has practiced on only one forger, so a different forger can possibly still fool it.
