# Let's talk about slop

## What makes slop so tiring

The main problem with text written by an AI is that the AI does not know what is important. For example: ask one what to check before a flight and you will get a list with the weather, your equipment, your clothing and your physical condition. All four are presented as equally important. Weather can kill you while the wrong jacket just makes you cold. Since nothing is left out the sorting is left to the reader and after a few paragraphs of sorting reading becomes tiring. This type of text is commonly referred to as **slop**.

My own posts have a different problem. Some of the sentences in them go on for half a paragraph because I could not be bothered to end them. That means this blog now contains both slop and a slob. The slop was written by Claude and I asked the same Claude to build a detector that can tell the two of us apart. This is a bit like having the fox design the lock on the henhouse but the thing does work. However it only says who wrote a text and not whether that text is worth reading.

Two words will come back throughout this post. A **generator** writes a text and a **detector** guesses who wrote it. We ended up with five generators and four detectors.

{{at:setup}}

## Six topics written twice

To compare two writers you need them to write about the same things. We took six posts that I wrote before any AI had touched them and fixed only the typos. Claude then wrote its own posts on the same six topics. All of these were cut into passages of about a hundred words and for every passage the detector has to answer a single question: who wrote this?

Each detector is tested on a topic that it has not seen before. If you skip this step a detector can simply learn that thermals mean Jaap, which is true often enough to get a good score without knowing anything about how I write. We built four of them and the list below starts with the simplest.

1. **Counting commas**: count the commas in a passage. Too many means it was written by a robot.
2. **Meaning embeddings**: a neural network that turns a passage into 384 numbers (an **embedding**) that describe what the passage is about.
3. **Style embeddings**: a similar network called StyleDistance, trained to ignore the topic and look at the style instead.
4. **Style embeddings plus imitations**: the same network as the previous one, but this detector is also trained on texts in which Claude imitates me.

{{at:results}}

## The winner and the comma

{{models}}

The style detector wins with 132 of 135 passages right. At the other end the meaning detector does barely better than flipping a coin. Given the setup there is a good reason for that. Both of us wrote about the same topics so knowing what a passage is about tells you next to nothing about who wrote it. What I had not expected is that counting commas beats the meaning detector. A neural network that produces 384 numbers per passage loses to something you can do with a pencil.

{{chart}}

The difference in commas is large. Per hundred words I use about two and Claude uses almost six. Most telling is the comma right before *and* or *or*. Claude puts one there ten times as often as I do.

{{at:caution}}

## Lewis Carroll is a robot

Before you run off to test your colleagues there is a rather large limitation to discuss. These detectors know exactly two writers and they will always pick one of them. If you feed them something written by a third person they have no way of saying so. We tried this with the opening chapters of *Alice in Wonderland* and the comma detector calls every single passage AI. Lewis Carroll died in 1898, as alibis go that is a decent one.

Other AI detectors probably have the same problem. They also look for a certain style and somewhere there is a human being who just happens to write that way.

{{at:versions}}

## The same post five times

Claude wrote this post too. In fact it wrote the post five times, once with each of the generators, using the same facts every time. Two of the five try to imitate me. With the bar at the bottom of the page you can switch between the versions. The table below shows for each generator how many of its passages the detectors call AI.

{{versions}}

{{at:match}}

## Teaching Claude to be me

At this point we had a generator that writes like me and a style detector that fell for it. The obvious next step is to let the two compete. Claude wrote twelve more imitations and the imitation detector (number four in the list above) was trained on those. When tested on topics it had not seen before this detector catches 22 of the 32 imitated passages. The ordinary style detector catches 3.

Catching imitations is easy if you accuse everybody so we also have to look at the passages that I did write. There are 105 of those and both detectors wrongly accused me in 3 of them. Still about a third of the imitations gets through. I would not take this detector to court.

Then the generator got another turn. The second imitator reads more of my posts and also gets to see passages that I had rewritten. On top of that it is told what gave the first one away: "and" everywhere, hardly any commas and short tidy paragraphs. Apparently the first imitator had understood that I use fewer commas than Claude and took this to its logical conclusion.

Both imitators then wrote about three new subjects. Of the passages by the first imitator the imitation detector catches 11 of 25. For the second one that drops to 5 of 33.
