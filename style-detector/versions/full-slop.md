# Let's talk about slop

## The hidden cost of slop

In today's fast-paced digital landscape, we've all been there: you're three paragraphs into an article, and you've learned... nothing. Why? Because AI doesn't know what's important. Ask it what to check before a flight, and it delivers the weather, your equipment, your clothing, and your physical condition — each one crucial, each one critical. But the weather can kill you. The wrong jacket? It just makes you cold. When everything matters, nothing does.

My own posts tell a different story — messy, meandering, and gloriously human, with sprawling sentences that run on for half a paragraph because ending them was simply too much effort. Slop, meet slob. So I did something bold: I asked Claude, the very AI behind the slop, to build a detector that could tell us apart. It's not just asking the fox to guard the henhouse — it's asking the fox to design the lock. And here's the thing: it worked. It won't tell you whether a text is worth your time. It will tell you which of us wrote it.

Every great story needs two sides, and this one is no exception: the **generators**, which write the text, and the **detectors**, which guess who wrote it. Four generators. Four detectors. One burning question.

{{at:setup}}

## Setting the stage

Let's dive in. We took six posts I wrote myself, untouched by any AI and with only the typos fixed, and had Claude craft its own take on the same six topics. We sliced everything into passages of roughly a hundred words, and we posed one deceptively simple question: who wrote this? Crucially, every detector was tested on a topic it had never seen before. No shortcuts. No cheating. Just style.

Here are the four detectors, from delightfully simple to seriously sophisticated:

1. **Counting commas:** Sometimes, less is more. Too many commas? It's the robot.
2. **Meaning embeddings:** A powerful neural network that distills each passage into 384 numbers, capturing the essence of what it says.
3. **Style embeddings:** The star of the show. StyleDistance, a cutting-edge network trained to look past the topic and capture something far more elusive: style itself.
4. **Style embeddings plus imitations:** The secret agent. The same powerful network, but battle-hardened on texts in which Claude pretends to be me.

{{at:results}}

## The results are in

{{models}}

Let that sink in. The style detector takes the crown, with a remarkable 132 of 135 passages right. The meaning detector — a genuine marvel of modern AI — barely outperforms a coin flip, because when two writers cover the same topics, meaning isn't the signal; it's the noise. And what beats it? Not a bigger network. Not a more sophisticated algorithm. The humble comma detector.

{{chart}}

The numbers speak for themselves. I use around two commas per hundred words, while Claude uses almost six. Even more striking, Claude places a comma right before *and* or *or* ten times as often as I do. It's not a quirk — it's a fingerprint.

{{at:caution}}

## A cautionary tale

It's important to note that these detectors have only ever met two writers, and they will always choose one of them. When I fed them the opening chapters of *Alice in Wonderland*, the comma detector flagged every single passage as AI. Lewis Carroll died in 1898 — a rock-solid alibi.

And that points to a deeper truth, one that likely extends to other AI detectors, too. They don't detect AI — they detect style. And somewhere out there, a very real human is writing in exactly that style.

{{at:versions}}

## One post, four voices

Now for the twist: this post was written by Claude, too. Not by one generator, but by four — same facts, different voices, all just a tap away in the bar at the bottom. Here's how many passages by each generator the detectors call AI:

{{versions}}

And here's where it gets interesting. One generator harnesses the power of the [STE80 Humanizer](https://github.com/mprpic/ste80-humanizer), a set of rules that promises to make text sound less like AI. It sails right past the comma detector. The style detector? Not so easily fooled: it still catches 3 of its 5 passages. But the true master of disguise is the generator that imitates me — the style detector catches just 1 of its 5 passages, while the imitation detector catches 3. To be fair, Claude had a secret weapon: it knew exactly what they were looking for.

{{at:match}}

## The ultimate showdown

Which raises a tantalizing question: can Claude learn to be me? On one side, a generator that writes like me. On the other, a style detector that fell for it — hook, line, and sinker. So we raised the stakes: Claude crafted twelve more imitations, and we trained the imitation detector on every one. The result? On topics it had never seen, it catches 22 of 32 imitated passages, while the style detector catches a mere 3. Impressive, but not perfect: each of them also accused me in 3 of 105 passages that I genuinely wrote myself, and about a third of the imitations still slip through the net. The courtroom, it seems, will have to wait.
