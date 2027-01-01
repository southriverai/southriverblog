# Let's talk about slop

## Why slop is so tiring to read

AI doesn't know what is important. Ask it what to check before a flight and it will tell you about the weather and your equipment and your clothing and your physical condition as if they all matter equally. The weather can kill you while the wrong jacket just makes you cold. Nothing is left out so the reader has to do the sorting and that gets tiring quickly.

My own posts have different problems. They are full of typos and sentences that take up half a paragraph and one of them has a "plastic back" in it that should have been a bag. So this blog now has both slop and a slob.

The slop was written by Claude and I asked Claude to build a detector that can tell the two of us apart. This is a bit like asking the fox to design the lock on the henhouse but it works. Do note that it only says who wrote a text and not whether the text is worth reading.

{{at:setup}}

## How the test works

We started with six posts that I wrote before any AI had touched them. Claude then wrote its own posts on the same six topics. We cut everything into passages of about a hundred words and for every passage the question is simply who wrote it.

Each model is tested on a topic it has not seen before because otherwise it could just learn that thermals mean Jaap. We tried three models and the simplest one goes first:

1. **Counting commas**: if there are too many of them it was the robot.
2. **Meaning embeddings**: a neural network that turns a passage into 384 numbers that describe what it is about.
3. **Style embeddings**: a similar network called StyleDistance that was trained to ignore the topic and look at the style instead.

{{at:results}}

## Who won

{{models}}

The style network wins and gets 133 of the 136 passages right. The meaning network is barely better than flipping a coin and that makes sense because we both wrote about the same topics. What surprised me is that counting commas came in second.

{{chart}}

I use about two commas per hundred words and Claude uses almost six. It gets worse when you look at commas right before *and* or *or* because Claude writes those ten times as often as I do.

{{at:outside}}

## Outside the test

Six topics is not a lot of evidence so we also tried two posts that none of the models were trained on. The first is [CCC wings are dumb](https://github.com/southriverai/southriverblog/blob/main/style-detector/data/test/ccc-wings-are-dumb.md) and it was written by Claude. The style network catches 33 of its 43 passages and the comma counter does even better with 38.

The second is [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas) and there Claude was trying to sound like me. The style network only catches 5 of the 13 passages. So our best model is easy to fool if you put on a disguise.

There are also tools that promise to make a text sound less like AI. We rewrote the CCC post with the rules of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) to see if that would do the trick. It did not help. The style network caught 35 of 43 passages before the rewrite and 36 of 45 after it.

{{at:caution}}

## Lewis Carroll was probably not a robot

These models know exactly two writers and they will always pick one of them. We gave the comma counter the opening chapters of *Alice in Wonderland* and it called every single passage AI. Lewis Carroll died in 1898 so I would say he has a decent alibi.

I suspect other AI detectors have the same problem. They look for a certain style and somewhere there is a human who just happens to write that way.

{{at:versions}}

## Six versions of this post

I should perhaps mention that Claude wrote this post too. It did so six times with the same facts and you can switch between the versions with the bar at the bottom. The table below shows how many passages of each version the models call AI.

{{versions}}

{{at:match}}

## Can Claude learn to be me?

If you have a machine that writes like Jaap and a machine that catches it then the obvious thing to do is let them compete. The idea comes from machine learning where it is called a GAN. In a real GAN both sides learn from each other. Here Claude only got to see its scores and try again while the detector was retrained on all the fakes after every round.

Both sides were given a pile of my old essays to work with. Those will stay private because some of them are terrible.

Claude wrote ten passages per round. In round one none of them were caught because the detector had never seen Claude imitate anyone. After that it got harder. Claude tried being boring and being chatty and it even tried typos but by round five all ten were caught and rewriting them did not help.

For the final exam we put together a jury of four models. These were the style network and three others that are not in the list above. Claude had to write twelve new passages without seeing any scores and the jury caught all twelve.

Before I get too proud of this jury I have to admit that it also looked at 122 passages that I really did write and accused me in 7 of them. It has also only ever practiced on one forger so someone else might still get through.
