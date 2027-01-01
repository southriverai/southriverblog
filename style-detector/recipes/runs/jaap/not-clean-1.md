# Let's talk about slop

## Everything is important

The trouble with AI writing is that the AI doesn't know what is important. Ask it what you should check before a flight and it will tell you about the weather and your equipment and your clothing and your physical condition as if they all matter the same amount. The weather can kill you. The wrong jacket makes you cold. Nothing is left out so the sorting is left to the reader and that is tiring.

My own posts have different problems. They have typos and sentences that take up half a paragraph and somewhere in there is a "plastic back" that should have been a bag. So this blog now has both slop and a slob. Claude wrote the slop and I asked Claude to build a detector that can tell the two of us apart. This is a bit like asking the fox to design the lock on the henhouse but it works. It only tells you who wrote a text though. Whether the text is worth reading you still have to find out yourself.

{{at:setup}}

## Six topics and two writers

We started with six of my posts from before any AI had touched them and Claude wrote its own posts on the same six topics. Then we cut everything into passages of about a hundred words and asked the same question for each passage: who wrote this? Every model was tested on a topic it had not seen before because otherwise it could simply learn that thermals mean Jaap.

We tried three models and I will start with the simplest one:

1. **Counting commas**: if there are too many of them it was the robot.
2. **Meaning embeddings**: a neural network that turns a passage into 384 numbers that describe what it is about.
3. **Style embeddings**: a similar network called StyleDistance that was trained to ignore the topic and look at the style.

{{at:results}}

## The commas come second

{{models}}

The style network wins and gets 133 of the 136 passages right. The meaning network is barely better than flipping a coin and that makes sense because we both wrote about the same topics. What surprised me is that second place goes to counting commas.

{{chart}}

I use about two commas per hundred words and Claude uses almost six. The comma before *and* or *or* is even worse because Claude writes that one ten times as often as I do. I suppose somebody taught it to write properly.

{{at:outside}}

## Two posts nobody trained on

Six topics is not a lot of evidence so we also tried two posts that none of the models were trained on.

The first is [CCC wings are dumb](https://github.com/southriverai/southriverblog/blob/main/style-detector/data/test/ccc-wings-are-dumb.md) and Claude wrote it. The style network catches 33 of the 43 passages and the comma counter catches 38. The second is [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas) and there Claude was trying to sound like me. Of that one the style network only catches 5 of the 13 passages. So our best model is easy to fool if you put on a disguise.

There are also tools that promise to make your text sound less like AI. We rewrote the CCC post with the rules of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer) to see if that would help and it did not. The style network caught 35 of 43 passages before the rewrite and 36 of 45 after it.

{{at:caution}}

## Lewis Carroll was not a robot

Before you use this on your colleagues you should know that these models have only ever met two writers and they will always pick one of them. We gave the comma counter the opening chapters of *Alice in Wonderland* and it called every single passage AI. Lewis Carroll died in 1898 and I think that is a decent alibi.

I suspect other AI detectors have the same problem. They look for a certain style and somewhere there is a human who just writes that way.

{{at:versions}}

## You are reading one of six

Claude wrote this post too. It actually wrote it six times with the same facts and you can switch between the versions with the bar at the bottom. The table below shows how many passages of each version the models call AI.

{{versions}}

{{at:match}}

## Can Claude learn to be me?

If you have a machine that tries to write like me and another machine that tries to catch it then you can let them compete. The idea comes from machine learning where it is called a GAN. In a real GAN both sides learn from the fight. Here Claude only got to see its scores and try again while the detector was retrained on all the fakes after every round.

Both sides got a pile of my old essays to study. Those stay private because some of them are terrible.

Claude wrote ten passages per round. In the first round none of them were caught because the detector had never seen Claude imitate anyone. After that it got harder. Claude tried being boring and it tried being chatty and it even tried typos but by round five all ten passages were caught and rewriting them didn't help anymore.

For the final exam we put together a jury of four models. One was the style network and the other three are not in the list above. Claude wrote twelve new passages and this time it did not get to see any scores. All twelve were caught.

Before I get too proud of this jury I should mention that it also looked at 122 passages that I really did write and accused me of being Claude in 7 of them. Perhaps I was having a tidy day. It has also only practiced on one forger so someone else might still get through.
