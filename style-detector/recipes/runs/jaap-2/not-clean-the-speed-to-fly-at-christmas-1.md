# The speed to fly at Christmas

## Where we left off

Last year I trained a small neural network to fly a paraglider and wrote about it in [the speed to fly in 2026](/posts/the-speed-to-fly-in-2026). The network beat every strategy I could think of. Unfortunately it did so in a very poor model of the atmosphere that had about as much weather in it as a shoebox. Since then I have built a better model from [19 million logged climbs](/posts/a-slightly-more-advanced-model-for-paragliding-atmospherics) and the obvious next step is to put the two together.

The question is whether this results in a better strategy. The short answer is yes. The new network flies about 10% further than the best **three zones** strategy, where you take any lift near the ground and only good lift in the middle and ignore nearly everything at the top.

## A simulator with an evening

In the old simulator every day was the same day. The ceiling sat at 1000 meters and after six hours somebody turned off the sun. In the new one the date sets the average climb. Climbs are strongest around noon and fade from there. Within a single thermal the speed now depends on height as well: slow near the ground, fastest in the middle and slow again near the top. On half of the days the ceiling is below about 1450 meters and the thermals are on average 1.75 km apart.

The pilot has very little to do in all this. Every 30 seconds there is one decision to make: keep climbing or leave at **full bar** (the speedbar fully pressed). When leaving the wing does 10 m/s forward and 1 m/s down and that is all the simulator knows about wings.

Two numbers in the model are guesses. I let the strength of thermals vary by 50% from one thermal to the next and the strength of days by 30% from one day to another. Everything below depends on those two to some degree.

## Paying for distance in height

A wing that goes 10 m/s forward and 1 m/s down has a **glide ratio** of 10. Each meter climbed is therefore worth 10 meters of distance no matter when or where you climbed it. For example: 300 meters of extra height in a thermal at noon buys 3 km and the same 300 meters late in the day also buys 3 km. If you want to fly further you have to climb more meters before the day ends.

Seen this way a slow climb is expensive because it uses up the good part of the day. Leaving is not free either. Every time you leave a thermal you place a bet on the next one and the stake is your height. Close to the ceiling you can afford to lose a few of those bets but near the ground the casino closes after one.

This also makes the network easier to train. Instead of waiting until the end of the flight to hand out a reward I now reward the network for every meter climbed. Training took 230 thousand flights with 63 million decisions in them. On an ordinary processor that is done in under fifteen minutes.

## Ten thousand days

To compare the strategies I had all of them fly the same 10,000 days. None of these days were used in training. **Always thermal** takes every climb as far as it goes and the three zones strategy was tuned to this simulator first.

| Strategy | Median distance (km) | Flights under 30 km |
| :---- | :---- | :---- |
| Always thermal | 72.6 | **6.0%** |
| Three zones (tuned) | 86.9 | 7.2% |
| Network of 2026 | 85.6 | 13.9% |
| **New network** | **95.8** | 6.6% |

The new network wins on distance and lands early almost as rarely as the strategy that never skips a climb. The network of 2026 ends up just behind the three zones and has by far the most short flights. In its defence I did not retrain it. Having grown up under a sun that switches off after six hours it had never seen a sunset.

How much further can this go? To find out I also built a cheater that knows exactly how strong the day is. On an average 15 July the cheater gets a median of 110.6 km while the network gets 109.5 km on that same day. Knowing the day in advance is worth about one kilometer. There is very little left to win by making the pilot smarter so the next improvement has to come from the simulator.

## What the network does up there

When I look at the decisions of the network there are no zones to be found. What it learned is nearly a straight line: the higher you are the pickier you get. Around midday it takes nearly anything near the ground. Halfway up it wants about 0.8 m/s and near the top it leaves anything under 1.7 m/s. Later in the day the whole line drops. At 15:00 solar time the network takes everything in the bottom half.

Since few people fly with a neural network strapped to their leg I also made a version for humans. I call it the **sliding scale** and it is expressed in terms of a typical climb for that day:

* A quarter of the way up: take nearly anything.
* Halfway: take anything that is more than half of a typical climb.
* Three quarters up: only take a typical climb or better.
* Near the ceiling: only take a climb that is a third better than typical.
* From 13:30 solar time: get less picky until you take everything two hours later.

For example: if a typical climb is 1.5 m/s you want more than 0.75 m/s halfway up and 1.5 m/s at three quarters. Near the ceiling only 2 m/s will do. Flown like this the sliding scale gets a median of 94.2 km and that is pretty close to the network it was copied from. The price is in the bad days. With the sliding scale 10.0% of the flights end under 30 km where the network has 6.6%.

The times above are in **solar time** (the sun is at its highest at 12:00) and your watch most likely disagrees. In Bulgaria in summer 13:30 solar time is almost three in the afternoon.
