# Let's talk about slop

## Why slop is so tiring

The problem with AI writing is that AI doesn't know what is important. Ask it what to check before a flight and it will tell you to check the weather and your equipment and your clothing and your physical condition as if these all matter equally. The weather can kill you. The wrong jacket just makes you cold. Nothing is left out so the sorting is left to the reader and that gets tiring quickly.

My own posts have different problems. There are typos and there are sentences that take up half a paragraph and somewhere there is a "plastic back" that should have been a bag. So this blog now has both slop and a slob.

The slop was written by Claude and I asked Claude to build a detector that can tell the two of us apart. This is a bit like asking the fox to design the lock on the henhouse but it works. Do note that it only says who wrote a text and not whether the text is worth reading. I suspect I would not always like the answer to that second question.

{{at:setup}}

## How the test works

We took six posts that I wrote before any AI had touched them and Claude wrote its own posts on the same six topics. Then we cut everything into passages of about a hundred words and asked one question about each passage: who wrote this?

Every model is tested on a topic it has not seen before. Otherwise it could simply learn that thermals mean Jaap, which is mostly true but not very useful. We tried three models and the simplest one comes first:

1. **Counting commas.** If there are too many commas it is a robot.
2. **Meaning embeddings.** A neural network that turns a passage into 384 numbers that describe what the passage is about.
3. **Style embeddings.** A similar network called StyleDistance that was trained to ignore the topic and look at the style instead.

{{at:results}}

## Who won

{{models}}

The style network wins and gets 133 of 136 passages right. The meaning network is barely better than flipping a coin and that makes sense because we both wrote about the same topics. What surprised me is that counting commas came second. You can do that with a pencil.

{{chart}}

I use about two commas per hundred words and Claude uses almost six. The difference is even bigger for a comma right before *and* or *or* because Claude writes those ten times as often as I do.

{{at:outside}}

## Outside the test

Six topics is not a lot of evidence so we also tried two posts that none of the models had trained on.

The first is [CCC wings are dumb](https://github.com/southriverai/southriverblog/blob/main/style-detector/data/test/ccc-wings-are-dumb.md) and it was written by Claude. The style network catches 33 of its 43 passages and the comma counter does better with 38. The second is [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas) and that one was written by Claude while it was trying to sound like me. Here the style network catches only 5 of 13. So our best model is easy to fool if you put on a disguise.

There are also tools that promise to make a text sound less like AI. We rewrote the CCC post with the rules of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) to see if that would get it past the detector and it did not help at all. The style network caught 35 of 43 passages before the rewrite and 36 of 45 after it.

{{at:caution}}

## Before you accuse anyone

These models know exactly two writers and they always pick one of them. If you show them a text by somebody else they will not tell you that they have no idea.

We gave the comma counter the opening chapters of *Alice in Wonderland* and it called every single passage AI. Lewis Carroll died in 1898 and I think that is a decent alibi. Other AI detectors probably have the same problem because they are also looking for a style and there is always some human who happens to write that way.

{{at:versions}}

## Six versions of this post

I should perhaps mention that Claude wrote this post too. It did so six times with the same facts and you can switch between the versions with the bar at the bottom of the page. The table below shows how many passages of each version the models call AI.

{{versions}}

{{at:match}}

## Can Claude learn to be Jaap?

If you have a machine that writes like me and another machine that tries to catch it then the obvious thing to do is to let them compete. This idea comes from machine learning where it is called a GAN. In a real GAN both sides learn from every round. In our version Claude only got to see its scores and try again while the detector was retrained on all the fakes after every round.

Both sides were given a pile of my old essays to work with. Those essays are staying private because some of them are terrible.

Claude wrote ten passages per round. In round one none of them were caught because the detector had never seen Claude imitate anyone. After that Claude tried being boring and being chatty and it even tried adding typos, which I am choosing not to take personally. By round five all ten passages were caught and rewriting them didn't help anymore.

Then there was a final exam. Claude wrote twelve new passages without getting to see any scores and they were judged by a jury of four models: the style network and three others that are not in the list above. All twelve were caught. The jury also accused me in 7 of the 122 passages that I really did write myself so I suppose I am about six percent robot.

The detector has only ever practiced on one forger though. If someone else sits down and tries to write like me they might just get through.
