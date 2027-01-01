# The speed to fly at Christmas

## Where we left off

Last year I trained a small neural network to fly a paraglider and wrote about it in [the speed to fly in 2026](/posts/the-speed-to-fly-in-2026). It beat every strategy I could think of but it did so in a very poor model of the atmosphere. Since then I have built a better model from [19 million logged climbs](/posts/a-slightly-more-advanced-model-for-paragliding-atmospherics). So the obvious question is whether we find a better strategy if we put the two together. We do and it flies about 10% further than the best three zones strategy.

## A less terrible atmosphere

In the old simulator every day was the same. The ceiling was at 1000 meters and after six hours somebody turned off the sun. In the new one the date sets the average climb and the climbs are strongest around noon and then fade. Thermals are slow near the ground and fastest in the middle and slow again near the top. On half of the days the ceiling is below about 1450 meters and the thermals are on average 1.75 km apart.

Every 30 seconds the pilot decides to either keep climbing or leave at **full bar**, which means with the speedbar fully pressed. The wing flies 10 m/s forward and sinks 1 m/s while doing so. Two numbers in all of this are still my own guesses. I put the spread between thermals at 50% and the spread between days at 30%.

## Trading seconds for meters

This wing has a glide ratio of 10 so each meter you climb is worth 10 meters of distance and it does not matter when or where you climbed it. If you want to fly further you have to climb more meters before the day ends. A slow climb is still a climb but you pay for it with the good part of the day. Leaving is a bet on the next thermal and the stake is your height.

This also makes the training easier because I can reward the network for every meter it climbs instead of waiting for the end of the flight. It flew 230 thousand flights and took 63 million decisions in under fifteen minutes on an ordinary processor. I suspect it now has rather more airtime than I do.

## The results

I let all the strategies fly the same 10,000 days and none of those days were used in training.

| Strategy | Median distance (km) | Flights under 30 km |
| :---- | :---- | :---- |
| Always thermal | 72.6 | **6.0%** |
| Three zones (tuned) | 86.9 | 7.2% |
| Network of 2026 | 85.6 | 13.9% |
| **New network** | **95.8** | 6.6% |

The old network does not look great here but I did not retrain it and the poor thing had never seen a sunset.

I also wanted to know how much there is left to gain so I built a cheater that knows exactly how strong the day is going to be. On an average 15 July the cheater flies a median of 110.6 km and the network gets 109.5 km on that same day. That leaves very little to win with a smarter pilot so the next improvement has to come from the simulator.

## What the network learned

The network does not seem to believe in zones. What it learned is nearly a straight line where you get pickier the higher you are. Around midday it takes nearly anything near the ground and halfway up it wants about 0.8 m/s and near the top it leaves anything under 1.7 m/s. At 15:00 solar time it takes everything in the bottom half.

Most of us do not fly with a neural network on our lap so I made a version for humans that I call the **sliding scale**:

* **A quarter of the way up**: take nearly anything.
* **Halfway**: take a climb if it is more than half of a typical one.
* **Three quarters up**: take only a typical climb or better.
* **Near the ceiling**: take only climbs that are a third better than typical.
* **From 13:30 solar time**: get less picky until two hours later you take everything.

The sliding scale gets a median of 94.2 km, which is close to the network, but 10.0% of its flights end under 30 km so you will perhaps be walking a bit more often. Do mind that this is solar time and not the time on your watch. In Bulgaria in summer 13:30 is almost three in the afternoon.
