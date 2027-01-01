# Let's talk about slop

## Why slop is hard to read

AI does not know what is important. Ask it what to check before a flight. It tells you to check the weather, your equipment, your clothing and your physical condition. But the weather can kill you, and the wrong jacket only makes you cold. AI gives everything the same importance and leaves nothing out. The reader must then find the important parts, and that is tiring.

My own posts have a different problem. Some sentences are half a paragraph long, because I was too lazy to end them. So this blog has slop, and it also has a slob. Claude wrote the slop. I asked Claude to build a detector that can tell the two of us apart. That is like asking the fox to design the lock on the henhouse, but the detector works. It cannot tell you if a text is worth reading. It can only tell you which of us wrote it.

This post uses two words for two different things. A generator writes a text. A detector guesses who wrote a text. There are four generators and four detectors.

{{at:setup}}

## How the test works

We took six posts that I wrote myself. We used the versions from before any AI changed them, and we fixed only the typos. Claude wrote its own post on each of the six topics. We cut all the texts into passages of about a hundred words. Then we asked each detector who wrote each passage. We always tested a detector on a topic that it had not seen before.

We compared four detectors. The simplest is first:

1. Counting commas. A text with too many commas is by the robot.
2. Meaning embeddings. A neural network turns each passage into 384 numbers that describe its meaning.
3. Style embeddings. This network is called StyleDistance. Its makers trained it to ignore the topic and to look only at the style.
4. Style embeddings plus imitations. This detector uses the same network. It also trained on texts in which Claude imitates me.

{{at:results}}

## Which detector won

{{models}}

The style detector won. It gets 132 of 135 passages right. The meaning detector is only a little better than a coin. Claude and I wrote about the same topics, so the meaning does not show who the writer is. The comma detector did better than the meaning detector.

{{chart}}

I use about two commas per hundred words. Claude uses almost six. Claude also puts a comma before *and* or *or* ten times as often as I do.

{{at:caution}}

## What a detector cannot do

These detectors know only two writers, and they always choose one of them. I gave them the first chapters of *Alice in Wonderland*. The comma detector said that AI wrote every passage. Lewis Carroll died in 1898, so he has a good alibi.

Other AI detectors probably have the same problem. They look for a style, and some humans write in that style.

{{at:versions}}

## Four versions of this post

Claude also wrote this post. It used four generators, and each got the same facts. Use the bar at the bottom to change the version. This is how many passages by each generator the detectors call AI:

{{versions}}

One generator uses the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer). This is a set of rules to make a text sound less like AI. The rules fool the comma detector. But the style detector still catches 3 of the 5 passages. The generator that imitates me does better. The style detector catches only 1 of its 5 passages. The imitation detector catches 3. But Claude knew what the detectors look for.

{{at:match}}

## Can Claude learn to write like me?

I now had a generator that writes like me and a style detector that did not catch it. The next step was a contest between them. Claude wrote twelve more texts that imitate me. We used them to train the imitation detector. Then we tested it on topics that it had not seen. It catches 22 of 32 imitated passages. The style detector catches 3. Each of the two detectors also said that AI wrote 3 of 105 passages that I wrote myself. The imitation detector misses a third of the imitations. Do not use it in court.
