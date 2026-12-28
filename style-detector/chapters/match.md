## Can Claude learn to be me?

At this point I had a machine that writes and a machine that catches it. Anyone who has worked in machine learning knows what comes next: you let them fight. In a generative adversarial network (GAN) a forger and a detective are trained against each other. The forger gets better at forging, the detective gets better at catching him and if all goes well you end up with a very good forger.

This is not a real GAN. Nothing inside Claude changes when it loses, it only gets to see its scores and try again. The detective does learn. After every round it was trained again on all the fakes so far. Both sides also got a pile of old essays from my personal drive. You don't get to read those, some of them are terrible. And I kept 19 passages from this blog out of the training to check that the detective does not start arresting me.

We did five rounds. Claude wrote ten passages in my voice, got its scores and rewrote the ones that got caught. This is how many of the ten the style network caught:

| Round | First try | After rewriting |
|---|---|---|
| 1 | 0 | no need |
| 2 | 4 | 0 |
| 3 | 10 | 9 |
| 4 | 7 | 7 |
| 5 | 10 | 10 |

The first round was a bit embarrassing for the detective. It had only ever seen Claude write like Claude, so a Claude with a fake mustache walked straight past it. In round two the forger escaped again but that took two rewrites and it had to cheat. It found out that dry and boring text gets a better score, so it became dry and boring. This is called gaming the metric.

After that it was over. The detective had seen enough mustaches. Claude tried being chatty, being formal, longer passages, more numbers and even typos. Nothing worked for long.

For the final exam Claude wrote twelve new passages and got no feedback at all. The detective from before the fight catches none of them. The detective from after the fight catches all twelve and does not accuse me once in 19 passages. So Claude did not learn to be me, but it was an excellent sparring partner for the machine that catches it.

There is a catch of course. When I take my old essays out of the training, the new detective still catches all twelve fakes but it also calls 5 of my 44 essay passages AI. It is a small experiment with one forger, and that forger had read my posts and knew how the detective works.

Then I asked both sides to try harder. The detective became a jury of four: the style network, the grammar model, the three character model and a small language model that measures how predictable every word is. The forger got two more rounds and a clear instruction to be less predictable. For the second exam it wrote twelve more passages and the jury caught all twelve. The jury is also a bit nicer to me. I gave it 122 passages of my own, each time from a text it had never seen. The style network alone accused me of being Claude 12 times and the jury 7 times. So if you ever get accused of being a robot, ask for a jury.

What gave it away? This is a guess and not something we measured, but Claude can copy my commas and my jokes. It has a harder time not finishing its thoughts. Every passage it writes is a tidy little essay with a clever last sentence. Mine just stop when I run out of coffee.
