# The speed to fly at Christmas

Last year I [trained a small neural network to fly a paraglider](/posts/the-speed-to-fly-in-2026). It beat every strategy I could think of, in what I described at the time as a very shit atmospheric model. Then I spent a good while [torturing 19 million climbs](/posts/a-slightly-more-advanced-model-for-paragliding-atmospherics) until they gave me a better one. It is Christmas and most of the thermals are on holiday, so this is a good time to put the two together and ask the question again: *can we choose a better speed to fly?*

The short answer is yes, about 10% further than the best three zones strategy I could find. The more interesting answer is that this time I could read what the network had learned, and it fits on a sticker on your cockpit.

If words like **bombing out** and **full bar** mean nothing to you, the first article explains the jargon.

## A less shit atmosphere

In the 2026 simulator every day was the same day. The ceiling was at 1000 meters, a thermal had one strength from bottom to top, and after exactly six hours somebody switched off the sun. The new simulator works like this:

* **The date matters.** Flights are spread over the year the way real logged climbs are, so mostly in summer. The season sets the average climb.
* **The clock matters.** Climbs are strongest around noon and fade after that. Thermals also become rarer, following the number of climbs that were logged at each hour. Nobody switches off the sun anymore. At some point you glide, there is nothing there, and you land.
* **Height matters.** A thermal is slow near the ground, fastest in the middle and slow again near the top.
* **The ceiling moves** with the strength of the day. Half of the days give you less than about 1450 meters to play with.
* **Thermals are spaced** by the chi-square-ish distribution from the last article, on average 1.75 km apart.

The strategy also got more freedom. In 2026 taking a thermal meant riding it to the ceiling. Now the pilot decides every 30 seconds: **A: keep climbing** or **B: leave at full bar**. The wing is still the same two numbers, 10 m/s forward and 1 m/s down.

Turning a set of fits into a world you can fly in means making some choices the data did not make for me:

* My time of day fit already had the season inside it. Multiplying it with the season curve would count winter twice, so I divided it out.
* The curve for speed within a climb averages well above 1 when you ride a thermal from bottom to top. I scaled it back, so that a full climb takes as long as the average climb in the data says it should.
* Ceilings in my data are above sea level and pilots generally are not. I put the valley floor at 700 meters.
* The fits describe averages, not how much one thermal differs from the next. I kept the spread of 50% from last year between thermals, and added 30% between days. These two numbers are guesses.

I will come back to what happens if these are wrong.

## Meters are all the same, seconds are not

There is a neat simplification hiding in this simulator. With a glide ratio of 10, every meter you climb is worth exactly 10 meters of distance. It does not matter when you climbed it or in which thermal. If $H$ is the height at take off and $h_i$ is what you gained in thermal $i$, then:

$$
X = 10 \cdot \left( H + \sum_i h_i \right)
$$

So the only way to fly further is to climb more meters before the day dies. That makes a slow climb expensive: not because it is bad, but because you are spending the good part of the day on it. Leaving it is a bet that the next one is better, and the stake is your height. This is MacCready's old idea again, except that now you do not know what the next thermal looks like, and you can lose.

It also turned out to be a much better way to train the network. Last year it only heard at the end of the flight how far it got, and had to work out for itself which of its decisions deserved the credit. Now it is rewarded for every meter at the moment it climbs it. I also moved to a more modern learning method called PPO. A training run of 230 thousand flights and 63 million decisions takes under fifteen minutes on an ordinary processor, no graphics card needed. I trained three networks from different random starts and they ended up within half a kilometer of each other, which is a decent sign that there is not much left to find.

## The results

All strategies flew the same 10,000 days with the same thermals. None of these days were used for training or tuning.

| Strategy Name | Median distance flown (km) | Top 10% of distance flown (km) | Flights under 30 km |
| ----- | ----- | ----- | ----- |
| NeverThermal | 10.2 | 15.0 | 100% |
| AlwaysThermal | 72.6 | 101.0 | **6.0%** |
| ThreeZones (1.0, 0.7) | 66.7 | 103.4 | 18.5% |
| ThreeZones (0.9, 0.5) | 75.4 | 111.8 | 13.7% |
| ThreeZones (0.8, 0.3) | 80.9 | 116.8 | 10.6% |
| ThreeZones (0.7, 0.1) | 84.2 | 119.0 | 8.7% |
| ThreeZones, tuned | 86.9 | 121.1 | 7.2% |
| NeuralNetwork from 2026 | 85.6 | 111.1 | 13.9% |
| **NeuralNetwork, Christmas edition** | **95.8** | **131.7** | 6.6% |

![Distances flown by three strategies over the same 10,000 days][image1]

**Being picky got more expensive.** ThreeZones (1.0, 0.7), the strictest of the bunch, beat always thermalling comfortably last year. In the new atmosphere its median flight is shorter, because it bombs out three times as often. The tuned version takes any thermal in the bottom half, only starts to be really critical above 80% of the ceiling, and even there settles for an average climb.

**Last year's network did better than I expected.** I dropped it into the new world without any retraining. In the median it keeps up with a well tuned three zones, which is not bad for something that had never seen a sunset. But it lands early twice as often as the new one and it does not get the long flights.

**The new network wins on both ends.** Last year it was more reliable but only slightly better on record flights. This year it flies 10% further than the tuned three zones in the median and 9% further in the top 10%, while bombing out about as rarely as a pilot who takes everything.

Here is what that looks like on one average day in July. Same take off, same thermals:

![The same July day flown by AlwaysThermal and by the neural network][image2]

AlwaysThermal spends the best hours of the day up against the ceiling, topping up in whatever comes along. The network skips the weak ones, lets itself sink down to 400 meters while it waits for something good, and leaves most thermals before the top. Both are on the ground around five, solar time, and the network is 25 km further.

### How good can it get?

Beating my own strategies is nice but it does not say how much is left on the table. For a single known day you can compute the best possible strategy, by working backwards from the evening. This is cheating: that pilot knows precisely how strong the day is and what the odds are, though not where the next thermal is. On an average 15 July the perfect cheater has a median of 110.6 km. The network, which has to find out about the day while flying it, gets 109.5 km.

In this simulator, the question is pretty much solved. Which mostly tells you that the next improvement has to come from the simulator.

## What did it learn?

A strategy that lives inside a neural network is not of much use when you are hanging under a wing with cold hands. So I asked it a simple question: on an average July day, at this height and this hour, what is the weakest climb you would still take?

![The weakest climb the network accepts by height, at three times of the day][image3]

I expected zones. There are none. It is close to a straight line: the higher you are, the pickier you should be. Around midday it takes nearly anything near the ground, wants about 0.8 m/s halfway up, and leaves anything under 1.7 m/s near the top. Then the afternoon arrives and the line collapses. At 15:00 solar time it takes everything in the bottom half and is not very demanding above it.

A straight line I can remember. So here is my human version, which I will call the **sliding scale**. Keep track of what a typical thermal looks like today, and then:

* **A quarter of the way up:** take anything that is not embarrassing.
* **Halfway up:** take anything better than half of a typical climb.
* **Three quarters up:** only take a typical climb or better.
* **Near the ceiling:** only stay if it is a third better than typical.
* **From 13:30 solar time:** get less picky by the minute. Two hours later, take everything.

And this holds for the thermal you are in as well. When it slows down below the line, leave.

Mind that this is solar time. In Bulgaria in summer 13:30 solar is almost three in the afternoon on your watch.

| Strategy Name | Median distance flown (km) | Top 10% of distance flown (km) | Flights under 30 km |
| ----- | ----- | ----- | ----- |
| ThreeZones, tuned | 86.9 | 121.1 | 7.2% |
| **Sliding scale** | 94.2 | 129.0 | 10.0% |
| NeuralNetwork, Christmas edition | 95.8 | 131.7 | 6.6% |

That is most of the gain of the network, without the network. What you lose is safety: it bombs out more often. That happens mostly on days with a low ceiling and usually after only a few thermals, when you do not yet know what typical looks like. So be humble until you do.

## What if I guessed wrong?

I made up a few numbers above, so I changed them and flew everything again without retraining. I tried days that are all equally good, thermals that are more alike, a flying day that lasts longer, and a valley floor at sea level. The distances move around quite a bit, up to about 20 km for the network. The order at the top does not: the network came first every time, the sliding scale second and the tuned three zones third, both in the median and in the top 10%.

So I would not trust the kilometers. Nobody should plan a retrieve based on my simulator. I do have some trust in the shape of the line.

There is still plenty missing. There is no wind and no terrain, and you find every working thermal on your line without searching for it. In real life you see clouds, birds and other pilots, and you know that the sunny ridge ahead usually works. All of that should make it easier to leave a weak climb. On the other hand my simulated pilot cores every thermal instantly and never gets tired, cold or scared. Also, my idea of when the day ends comes from when people stopped logging climbs, and some of them simply went for a beer.

So is this the speed to fly at Christmas? For my simulated pilots, yes, and for the rest of the year as well. For the rest of us: be greedy at the top, humble at the bottom, and stop being picky after lunch.

*Do you think you can do better?*  
*All the code used for this experiment, including the trained network, is published at:*  
[*https://github.com/southriverai/paraai/tree/a59128ecb999448bfcb014fcd046fff1605085b8*](https://github.com/southriverai/paraai/tree/a59128ecb999448bfcb014fcd046fff1605085b8)  
*Write your own strategies and compete!*

## What is next?

My thermals are still just numbers on a line. Real air flows over ridges, leans with the wind and sinks somewhere to make up for what goes up. The proper way to simulate that is computational fluid dynamics, or **CFD**. In the past CFD models were hard to use: you needed the right software, the right mesh, a lot of patience and preferably a PhD. But now AI is making everything easy, or so I am told. So there will be a *speed to fly in 2027*, and it will be fully CFD backed. Stay tuned for more flying machine learning!

[image1]: images/the-speed-to-fly-at-christmas/hist.png

[image2]: images/the-speed-to-fly-at-christmas/day.png

[image3]: images/the-speed-to-fly-at-christmas/threshold.png
