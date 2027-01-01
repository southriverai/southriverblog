Title: Let's talk about slop
First person: Jaap. "We" is Jaap and Claude.

1. Why slop is hard to read
- AI doesn't know what is important
- example: asked what to check before a flight, it lists weather, equipment, clothing, physical condition as equally important
- weather can kill; wrong jacket = cold
- nothing left out, reader has to sort, tiring
- Jaap's own posts: sentences of half a paragraph, because Jaap could not be bothered to end them
- pun: blog has slop and a slob
- Claude wrote the slop; Jaap asked Claude to build a detector that tells the two apart
- comparison: fox designing the lock on the henhouse; but it works
- says who wrote a text, not whether it is worth reading
{{at:setup}}
2. How the test works
- six posts by Jaap, from before any AI touched them, with only the typos fixed; Claude wrote its own on the same six topics
- cut into passages of about a hundred words; question per passage: who wrote it
- each model tested on a topic it had not seen, so it can't learn that thermals mean Jaap
- three models, simplest first, as a numbered list with a short explanation each:
  1. Counting commas: too many = robot
  2. Meaning embeddings: neural network, passage -> 384 numbers for what it is about
  3. Style embeddings: similar network, StyleDistance, trained to ignore topic and look at style
{{at:results}}
3. Who won
{{models}}
- style network wins, 132 of 135 passages right
- meaning network barely better than a coin; reason: same topics
- surprise: counting commas second
{{chart}}
- commas per hundred words: Jaap about two, Claude almost six
- comma before *and* / *or*: Claude ten times as often
{{at:caution}}
4. Caution
- models know two writers and always pick one
- opening chapters of *Alice in Wonderland*: comma counter calls every passage AI; Lewis Carroll died in 1898, decent alibi
- other AI detectors probably have the same problem: they look for a style, and some human writes that way
{{at:versions}}
5. Four versions of this post
- Claude wrote this post too, four times, same facts; switch with the bar at the bottom
- lead-in to a table: passages of each version the models call AI
{{versions}}
{{at:match}}
6. Can Claude learn to be Jaap
- a machine that writes like Jaap and one that catches it: let them compete
- round one: Claude fooled the detector every time
- detector learned from every fake; by round five it caught all ten
- it also accused Jaap in 12 of 122 passages Jaap did write, so not ready for court
