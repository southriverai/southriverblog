# Let's talk about slop

I wrote some of the posts on this blog, and an AI wrote the others. My posts had typos and very long sentences. In one of them, a plastic bag became a "plastic back". The AI posts had no such mistakes. So this blog has a slob and it has slop. I wanted to know if a machine can tell the two apart.

I asked Claude, the AI that wrote those posts, to build a detector for its own writing. That is like asking the fox to design the lock on the henhouse. The detector works.

{{at:setup}}

## How the test works

We took six posts that I wrote myself. We used the versions from before any AI changed them. Claude wrote its own post on each of the six topics. We cut all the texts into passages of about a hundred words. Then we asked each model who wrote each passage. We always tested a model on a topic that it had not seen before.

We compared six models. The simplest is first:

1. Counting commas. A text with too many commas is by the robot.
2. Burrows's Delta. Scholars have used this method since 2002 to find the author of an old play. It compares how often each writer uses the 150 most common words.
3. Grammar and rhythm. This is a small trained model with 174 measurements. It measures words such as *the* and *some*, punctuation and the length of sentences.
4. Runs of three characters. This model cuts the text into pieces of three characters. It learns from the 2,000 most common pieces.
5. Meaning embeddings. A neural network turns each passage into 384 numbers that describe its meaning.
6. Style embeddings. This network is called StyleDistance. Its makers trained it to ignore the topic and to look only at the style.

{{at:results}}

## Which model won

{{models}}

The meaning model is only a little better than a coin. Claude and I wrote about the same topics, so the meaning does not show who the writer is. The comma counter beats four of the five other models.

{{chart}}

I use about two commas per hundred words. Claude uses almost six. Claude also puts a comma before *and* or *or* ten times as often as I do.

Only the style network beats the comma counter. It gets 133 of 136 passages right. Six topics is a small test, but the style network stays ahead when we draw the topics again at random.

{{at:outside}}

## Posts from outside the test

Claude wrote [CCC wings are dumb](/posts/ccc-wings-are-dumb), and no model trained on it. The style network catches 33 of its 43 passages. The comma counter catches 38. Claude also wrote [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas), and there it tried to sound like me. The style network catches 5 of those 13 passages. The grammar model catches 11.

So the model that wins the test is also the easiest to fool with a disguise.

A humanizer did not help. The [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) is a set of rules that makes text read less like AI. Claude once rewrote the CCC post with those rules. The style network caught 35 of 43 passages before the rewrite and 36 of 45 after it.

{{at:versions}}

## Six versions of this post

Claude also wrote this post. It wrote the post six times, with the same facts and a different setting each time. This is how many passages of each version the models call AI:

{{versions}}

The humanizer fools the comma counter, but the style network still catches every passage. The version without commas does a little better. The versions that imitate me get away. Claude had an advantage there, because it already knew what the models look for.

{{at:caution}}

## What a detector cannot do

These models know two writers, and they always choose one of them. I gave them the first chapters of *Alice in Wonderland*. The comma counter said that AI wrote every passage. Lewis Carroll died in 1898, so he has a good alibi. He liked commas.

Every AI detector has this problem. It detects a style, and some humans write in that style.

The experiment has a weakness. The Claude that built the detector also wrote the training texts, and it had read my posts first. The code, the texts and the results are [in the repository of this blog](https://github.com/southriverai/southriverblog/tree/main/style-detector).

{{box}}
