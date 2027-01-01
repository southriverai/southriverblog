# Let's talk about slop

## Why slop is hard to read

AI does not know what is important. Ask it what to check before a flight. It tells you to check the weather, your equipment, your clothing and your physical condition. But the weather can kill you, and the wrong jacket only makes you cold. AI gives everything the same importance and leaves nothing out. The reader must then find the important parts, and that is tiring.

My own posts have a different problem. Some sentences are half a paragraph long, because I was too lazy to end them. So this blog has slop, and it also has a slob. Claude wrote the slop. I asked Claude to build a detector that can tell the two of us apart. That is like asking the fox to design the lock on the henhouse, but the detector works. It cannot tell you if a text is worth reading. It can only tell you which of us wrote it.

This post uses two words for two different things. A generator writes a text. A detector guesses who wrote a text. There are four generators and three detectors.

{{at:setup}}

## How the test works

We took six posts that I wrote myself. We used the versions from before any AI changed them, and we fixed only the typos. Claude wrote its own post on each of the six topics. We cut all the texts into passages of about a hundred words. Then we asked each detector who wrote each passage. We always tested a detector on a topic that it had not seen before.

We compared three detectors. The simplest is first:

1. Counting commas. A text with too many commas is by the robot.
2. Meaning embeddings. A neural network turns each passage into 384 numbers that describe its meaning.
3. Style embeddings. This network is called StyleDistance. Its makers trained it to ignore the topic and to look only at the style.

{{at:results}}

## Which detector won

{{models}}

The style detector won. It gets 132 of 135 passages right. The meaning detector is only a little better than a coin. Claude and I wrote about the same topics, so the meaning does not show who the writer is. The comma detector came second.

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

One generator uses the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer). This is a set of rules to make a text sound less like AI. The rules fool the comma detector. But the style detector still catches 3 of the 4 passages. The generator that imitates me does better. The style detector catches only 1 of its 5 passages. The other two detectors catch none. But Claude knew what the detectors look for.

{{at:match}}

## Can Claude learn to write like me?

I now had a generator that writes like me and a detector that catches it. The next step was a contest between them. In the first round, the generator fooled the detector every time. But the detector learned from every fake. In round five, it caught all ten. The detector also made mistakes. It said that AI wrote 12 of 122 passages that I wrote myself. Do not use it in court.
