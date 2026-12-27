# The slob and the slop

Some of the posts on this blog were written by me and some by an AI. My own posts came with typos, sentences that run on for half a paragraph and at least one plastic back that should have been a bag. The AI posts had none of that. So there is a slob on this blog and there is slop on this blog and I wanted a machine that can tell the two apart.

I asked Claude, the AI in question, to build a detector for its own writing. That is a bit like asking the fox to design the lock on the henhouse but it did come back with something that works. It also came back with an embarrassing explanation of why.

## How to catch a robot

The recipe is simple. Take the six posts I wrote myself, as they were before any AI was allowed to touch them. Let Claude write its own version of the same six topics. Cut everything into passages of about a hundred words and train a small model to say who wrote which.

The trap here is the topic. If all of my text is about paragliding then a lazy model learns that the word thermal means Jaap. So this one never gets to see such words. It only looks at the boring ones like *the*, *of* and *some*, at punctuation and at the rhythm of the sentences. And it is always tested on a topic that was hidden during training.

| Who wrote it | Passages | Called correctly |
| :---- | :---- | :---- |
| Me, five articles | 60 | 59 |
| Me, one science fiction story | 46 | 34 |
| Claude, the same six topics | 30 | 26 |

On my articles it is wrong once in sixty. On [The desk](/posts/the-desk) it is wrong about a quarter of the time. That is fiction with a lot of dialogue and apparently I write that more like a robot.

## The disguise did not work

Two posts are a better test because they were never used for training. [CCC wings are dumb](/posts/ccc-wings-are-dumb) was written by Claude. The detector calls 40 of its 43 passages AI. The other one is [The speed to fly at Christmas](/posts/the-speed-to-fly-at-christmas) which Claude wrote while trying to sound like me. That one does better but 9 out of 13 passages still get caught.

My favorite result is in the history of the CCC post. At some point it went through a full rewrite with the explicit goal to read less like AI. The average score before the rewrite was 0.80, where 0 is me and 1 is the machine. After the rewrite it was 0.81.

## It was the commas

Then I wanted to know what the model had actually learned. All of those features, all of that training. What gives the robot away?

<figure class="bars" role="img" aria-label="Commas per 100 words. Jaap's six posts 2.1, Claude imitating Jaap 4.4, Claude on the same topics 5.7, CCC wings are dumb 6.0.">
<style>.bars{margin:28px 0;font:15px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}.bars figcaption{font-weight:600;margin-bottom:12px}.bars div{display:grid;grid-template-columns:minmax(0,210px) minmax(0,1fr);gap:4px 14px;align-items:center;margin-bottom:10px}.bars span{display:flex;align-items:center;gap:8px}.bars i{height:18px;border-radius:0 4px 4px 0;background:#f47230}.bars .me i{background:#257de0}@media(max-width:560px){.bars div{grid-template-columns:minmax(0,1fr)}}</style>
<figcaption>Commas per 100 words</figcaption>
<div class="me">Me, six posts<span><i style="width:29.9%"></i>2.1</span></div>
<div>Claude imitating me<span><i style="width:62.8%"></i>4.4</span></div>
<div>Claude, the same six topics<span><i style="width:82%"></i>5.7</span></div>
<div>CCC wings are dumb<span><i style="width:86%"></i>6.0</span></div>
</figure>

Commas. I use about two of them per hundred words and Claude uses almost six. The strongest signal of all is a comma right before *and* or *or*. Claude does that ten times as often as I do.

So here is the whole detector in one line: count the commas and if there are more than four per hundred words it was the robot. That rule gets 121 out of 136 passages right. The trained model with its 174 features gets 119.

Yes. The machine learning lost to counting commas.

## Alice in Wonderland was written by a robot

Before you run off to accuse your colleagues there is a catch. This thing knows exactly two writers. Give it anybody else and it will still pick one of us.

I gave it the opening chapters of three classics. It calls 58% of *Alice in Wonderland* AI, 48% of *Moby Dick* and 45% of *Emma*. Lewis Carroll died in 1898 so he has a decent alibi. He just liked commas.

That is something to keep in mind for every AI detector and not only for this one. It never detects AI. It detects a style and somewhere there is always an innocent human who writes like that. The other way around is also easy: a robot that knows the trick can simply leave out the commas.

## A confession

The code, all the texts and the results are [in the repository of this blog](https://github.com/southriverai/southriverblog/tree/main/style-detector). The six Claude texts were written by the same Claude that built the detector and it had read my posts by then. That is not a clean experiment. The CCC post and the first draft of the Christmas post were written before anybody thought of a detector which is why I trust those more.

This post was also written by Claude, pretending to be me. The detector does not call a single passage AI. It had just found out about the commas.

## Try it yourself

Paste something below. It runs in your own browser and the text does not go anywhere. Blue sounds like me and orange sounds like the machine. When the score is too close to call it says so.

<div id="style-detector"><p><em>The box to paste your text in appears here on the blog.</em></p></div>
<link rel="stylesheet" href="/style-detector/tool.css">
<script type="module" src="/style-detector/tool.js"></script>
