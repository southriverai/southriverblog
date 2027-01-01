# Let's talk about slop

## Why slop is so tiring to read

The main problem with text written by AI is that the AI doesn't know what is important. For example: ask one what to check before a flight and you get a list with the weather, your equipment, your clothing and your physical condition. All of them are presented as equally important. The weather can kill you while the wrong jacket just makes you cold. Since nothing has been left out the sorting is now the job of the reader and after a few paragraphs of sorting that gets tiring.

Now my own posts are not exactly a pleasure cruise either. They contain sentences that go on for half a paragraph because I could not be bothered to end them. This means the blog currently has both slop and a slob. The slop was written by Claude and I asked Claude to build a detector that can tell the two of us apart. Although this is a bit like having the fox design the lock on the henhouse the thing does work. Note that it only says who wrote a text. Whether the text is worth reading is a different question and the detector has no answer to it.

Before we go on there are two words you will need. A **generator** writes a text and a **detector** guesses who wrote it. We ended up with five generators and four detectors.

{{at:setup}}

## Six topics and two writers

To test a detector you need texts of which you already know the writer. We took six of my posts from before any AI had touched them and fixed only the typos. Claude then wrote its own posts on the same six topics. All of this was cut up into passages of about a hundred words and for every passage the detector has to answer a single question: who wrote it?

If you train a detector on a post about paragliding and then test it on that same subject it can simply learn that thermals mean Jaap. That would give a great score and a useless detector. Therefore each detector is tested on a topic it had not seen before.

These are the four detectors, starting with the simplest:

1. **Counting commas**: count the commas in a passage. Too many means it was written by a robot.
2. **Meaning embeddings**: a neural network turns the passage into 384 numbers that describe what it is about.
3. **Style embeddings**: a similar network called StyleDistance that was trained to ignore the topic of a text and look at the style instead.
4. **Style embeddings plus imitations**: the same network as the previous one but this detector was also trained on texts in which Claude imitates me.

{{at:results}}

## Who won

{{models}}

The style detector wins with 132 out of 135 passages right. The meaning detector on the other hand does barely better than flipping a coin. In hindsight there is a decent reason for that. Claude and I wrote about the same topics, so 384 numbers describing the topic of a passage contain very little about the person or machine behind it. What I had not expected is that counting commas beats the meaning detector. An entire neural network loses here to something you can do with a pencil.

{{chart}}

If you look at the amount of commas the difference is rather large. I use about two per hundred words and Claude uses almost six. The comma directly before an *and* or an *or* is the most typical one. Claude puts one there ten times as often as I do.

{{at:caution}}

## Lewis Carroll is not a robot

There is an important caveat to these results. The detectors know exactly two writers and they always pick one of them, even when the text was written by somebody else entirely. To see what happens then we gave the comma detector the opening chapters of *Alice in Wonderland*. It called every single passage AI. Lewis Carroll died in 1898 and as alibis go that is a decent one.

Other AI detectors probably have the same problem. What they look for is a style and somewhere there is a human who happens to write that way.

{{at:versions}}

## The same post five times

Claude wrote this post as well. In fact it wrote the post five times with five different generators that all got the same facts. Two of these generators imitate me. You can switch between the versions with the bar at the bottom of the page. The table below shows how many passages by each generator are called AI by the detectors.

{{versions}}

{{at:match}}

## Can Claude learn to be me?

At this point we had a generator that writes like me and a style detector that fell for it. The obvious next step is to let the two compete. Claude wrote twelve more imitations and the imitation detector (number four on the list) was trained on those. On topics it had not seen before it catches 22 of the 32 imitated passages. The style detector only catches 3 of them. Both also accused me of being Claude in 3 of the 105 passages that I did write myself. With a third of the imitations still getting through I would not take this detector to court just yet.

Then it was the generator's turn again. We built a second imitator that gets to read more of my posts, together with passages that I had rewritten. It is also told what gave the first one away: the word "and" everywhere, hardly any commas and short tidy paragraphs. Both imitators then wrote about three new subjects. Of the 25 passages by the first imitator the imitation detector catches 11. For the second imitator that number drops to 5 out of 33.
