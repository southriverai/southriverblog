# Let's talk about slop

## Why slop is hard to read

AI does not know what is important. If you ask it what to check before a flight you get a list with the weather, your equipment, your clothing and your physical condition, all presented as equally important. The weather can kill you while the wrong jacket just makes you cold. Since nothing has been left out the sorting is now the job of the reader and after a few pages of sorting somebody else's list that gets tiring.

My own posts have a different problem. They contain sentences that go on for half a paragraph because I could not be bothered to end them. This means the blog now has both slop and a slob. The slop was written by Claude and I asked Claude to build a detector that can tell the two of us apart. Although this is a bit like having the fox design the lock on the henhouse it does work. What the detector gives you is who wrote a text. Whether that text is worth reading is a question you will have to answer yourself.

Before we start we need two words. A **generator** writes a text and a **detector** guesses who wrote it. In this post there are five generators and four detectors.

{{at:setup}}

## How the test works

For the test I took six of my posts from before any AI had touched them and fixed only the typos. Claude then wrote its own posts on the same six topics. We cut all of it into passages of about a hundred words and for every passage the detector has to answer a single question: who wrote this? Each detector is tested on a topic it has not seen before. Otherwise it could simply learn that thermals mean Jaap and get a decent score without knowing anything about how either of us writes.

There are four detectors, starting with the simplest:

1. **Counting commas**: count the commas in the passage. Too many means robot.
2. **Meaning embeddings**: a neural network that turns a passage into 384 numbers describing what it is about.
3. **Style embeddings**: a similar network called StyleDistance that was trained to ignore the topic and look at the style instead.
4. **Style embeddings plus imitations**: the same network as the previous one but also trained on texts in which Claude imitates me.

{{at:results}}

## Who won

{{models}}

The style detector wins with 132 of 135 passages right. The meaning detector on the other hand is barely better than flipping a coin. Given the setup there is a simple reason for this: Claude and I wrote about the same topics, so a network that only looks at what a passage is about has very little to work with. What I had not expected is that it also loses to counting commas. A neural network with 384 numbers per passage gets beaten by something you can do with a pencil.

{{chart}}

The difference in commas is large. I use about two per hundred words and Claude almost six. For a comma right before *and* or *or* the gap is even wider, as Claude puts one there ten times as often as I do.

{{at:caution}}

## Some caution

The detectors know exactly two writers and will always pick one of them. Neither of us is not an available answer. For example: when we feed the opening chapters of *Alice in Wonderland* to the comma detector it calls every single passage AI. Lewis Carroll died in 1898 and that is a decent alibi.

Other AI detectors probably have the same problem. In the end they are looking for a style and somewhere there is a human who happens to write that way.

{{at:versions}}

## Five versions of this post

Claude wrote this post too. In fact it did so five times, once with each generator and always from the same facts. Two of the five generators try to imitate me. You can switch between the versions with the bar at the bottom of the page. The table below shows for each generator how many of its passages the detectors call AI.

{{versions}}

{{at:match}}

## Can Claude learn to be Jaap?

At this point we have a generator that writes like me and a style detector that fell for it. The obvious next step is to let them compete. Claude wrote twelve more imitations and the imitation detector (number four on the list) was trained on those. On topics it had not seen before it catches 22 of the 32 imitated passages where the style detector catches only 3. Both of them also accused me of being Claude in 3 of the 105 passages that I did write myself. With about a third of the imitations still getting through I would not take this detector to court just yet.

Then the generator got another turn. The second imitator reads more of my posts as well as passages by Claude that I had rewritten. It is also told what gave the first one away: "and" everywhere, hardly any commas and short tidy paragraphs. To compare the two we had both of them write about three new subjects. Of the 25 passages by the first imitator the imitation detector catches 11. For the second imitator that drops to 5 of 33.
