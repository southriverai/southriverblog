# Let's talk about slop

In today's rapidly evolving digital landscape, one question looms larger than ever: who actually wrote this? On this very blog, some posts are mine — messy, meandering, and gloriously human — and some were crafted by an AI. My posts came with typos, sprawling sentences, and a now-legendary "plastic back" that should have been a bag. The AI's posts? Flawless. Polished. Soulless. Welcome to the battle of the slob and the slop.

So I did something bold: I asked Claude, the AI in question, to build a detector for its own writing. It's not just asking the fox to guard the henhouse — it's asking the fox to design the lock. And here's the thing: it worked.

{{at:setup}}

## Setting the stage

Let's dive in. We took six posts I wrote myself, untouched by any AI, and had Claude craft its own take on the same six topics. We sliced everything into passages of roughly a hundred words, and we posed one deceptively simple question: who wrote this? Crucially, every model was tested on a topic it had never seen before. No shortcuts. No cheating. Just style.

Here are the six contenders, from delightfully simple to seriously sophisticated:

1. **Counting commas:** Sometimes, less is more. Too many commas? It's the robot.
2. **Burrows's Delta:** A timeless classic from 2002, trusted by scholars to unmask the authors of old plays, comparing how often each writer uses the 150 most common words.
3. **Grammar and rhythm:** A nimble trained model that weaves together 174 measurements — from words like *the* and *some*, to punctuation, to the very length of a sentence.
4. **Runs of three characters:** Text, chopped into three-letter fragments, with the 2,000 most common ones revealing hidden patterns.
5. **Meaning embeddings:** A powerful neural network that distills each passage into 384 numbers, capturing the essence of what it says.
6. **Style embeddings:** The star of the show. StyleDistance, a cutting-edge network trained to look past the topic and capture something far more elusive: style itself.

{{at:results}}

## The results are in

{{models}}

Let that sink in. The meaning model — a genuine neural network — barely outperforms a coin flip. Why? Because we wrote about the same topics, meaning isn't the signal; it's the noise. And the humble comma counter? It outshines four of its five far more advanced rivals.

{{chart}}

The numbers speak for themselves. I use around two commas per hundred words, while Claude uses almost six. Even more striking, Claude places a comma right before *and* or *or* ten times as often as I do. It's not a quirk — it's a fingerprint.

Only one model rises above the rest: the style network, with a remarkable 133 of 136 passages right. Six topics is a modest sample, but the lead proves robust, holding firm even when the topics are redrawn at random.

{{at:outside}}

## Into the wild

But the lab is not the real world. [CCC wings are dumb](/posts/ccc-wings-are-dumb) was written by Claude and never used for training, and there the style network catches 33 of its 43 passages, while the comma counter catches 38. Then comes the real test: [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas), where Claude was actively trying to sound like me. The style network catches just 5 of 13. The grammar model? A resounding 11.

The lesson is clear: the champion of the lab is also the easiest to fool.

And what about humanizers? The CCC post was once rewritten with the rules of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer), designed to make text read less like AI. The style network caught 35 of 43 passages before, and 36 of 45 after. The mask didn't slip — it was never on.

{{at:versions}}

## One post, six voices

Now for the twist: this post was written by Claude, too. Not once, but six times — same facts, different settings. Here's how many passages of each version the models call AI:

{{versions}}

The pattern is unmistakable. The humanizer fools the comma counter, but not the style network, which still catches every last passage. Taking out the commas helps — a little. The versions that truly vanish? The ones that imitate me. To be fair, Claude had a secret weapon: by then, it knew exactly what the models were looking for.

{{at:caution}}

## The bigger picture

It's important to note that these models know exactly two writers, and they will always choose one of them. When I fed them the opening chapters of *Alice in Wonderland*, the comma counter flagged every single passage as AI. Lewis Carroll died in 1898 — a rock-solid alibi. He simply loved commas.

And that, ultimately, is the takeaway. AI detectors don't detect AI — they detect style. And somewhere out there, a very real human is writing in exactly that style.

In the spirit of transparency, the experiment isn't perfect: the training texts were written by the same Claude that built the detector, after it had read my posts. The code, the texts, and the full results are all available [in this blog's repository](https://github.com/southriverai/southriverblog/tree/main/style-detector).

{{box}}
