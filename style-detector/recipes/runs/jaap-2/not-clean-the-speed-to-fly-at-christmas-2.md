# The speed to fly at Christmas

Last year I trained a small neural network to fly a paraglider and wrote about it in [the speed to fly in 2026](/posts/the-speed-to-fly-in-2026). The network beat every strategy I could think of. Unfortunately it did so in a very poor model of the atmosphere. Since then I have built a better model from [19 million logged climbs](/posts/a-slightly-more-advanced-model-for-paragliding-atmospherics) but the two had never met. If you put the network and the better atmosphere together, is there still a better strategy to be found? There is and it flies about 10% further than the best version of the three zones strategy I could come up with.

## A less terrible atmosphere

In the old simulator every day was the same day. The ceiling (the highest point a thermal will take you to) was always at 1000 meters and after six hours somebody turned off the sun. In the new one the date sets the average climb. Climbs are strongest around noon and fade from there. Within the usable air the speed of a thermal now also depends on altitude: slow near the ground, fastest in the middle and slow again near the top. On half of the days the ceiling is below about 1450 meters and the thermals are on average 1.75 km apart.

The pilot in this simulator has a simple life. Every 30 seconds there is one decision to make: keep climbing or leave at **full bar** (with the speedbar fully pressed). The wing is reduced to two numbers as well and goes 10 m/s forward while sinking at 1 m/s.

Two of the numbers in the model are guesses. I set the spread in strength between thermals to 50% and the spread between days to 30%. Everything below depends on them to some degree.

## Trading meters for seconds

A wing that goes 10 m/s forward and 1 m/s down has a **glide ratio** of 10. For every meter you climb you get 10 meters of distance and for this exchange rate it does not matter when or where you did the climbing. For example: 500 meters of climb is worth 5 km whether you found it at noon over the takeoff or at the end of the afternoon in somebody's potato field. Flying further is therefore the same problem as climbing more meters before the day ends.

What does differ is the price of a meter in seconds. When you sit in a slow climb you are using up the good part of the day on meters that might have been cheaper elsewhere. Leaving is a bet on the next thermal being better and the stake is your height. If the bet goes wrong often enough you are standing in a field.

This also makes the network a lot easier to train. Instead of handing out a reward at the end of the flight I now reward the network for every meter climbed, so a decision gets its feedback pretty much right away. Training took 230 thousand flights with 63 million decisions in them. An ordinary processor gets through that amount of flying in under fifteen minutes.

## Ten thousand days of flying

To compare the strategies I had all of them fly the same 10,000 days. None of these days were used in training. **Always thermal** takes every climb to the top while **three zones** gets pickier in steps as you get higher, with the thresholds tuned for the new atmosphere.

| Strategy | Median distance (km) | Flights under 30 km |
| :---- | :---- | :---- |
| Always thermal | 72.6 | **6.0%** |
| Three zones, tuned | 86.9 | 7.2% |
| Network of 2026 | 85.6 | 13.9% |
| **New network** | **95.8** | 6.6% |

The new network flies the furthest and hardly lands early more often than the pilot who takes everything. The network of 2026 does not come out of this well. Its median is a little below that of the tuned three zones and nearly twice as many of its flights end within 30 km. In its defense I did not retrain the old network for the new atmosphere. Having grown up in a world with a ceiling of 1000 meters it had never seen a sunset.

How much is there left to gain? To get an idea I also built a cheater: a strategy that knows exactly how strong the day is going to be. On an average 15 July the cheater gets a median of 110.6 km and the network gets 109.5 km on that same day. With only about a kilometer between them there is little point in making the network any smarter. The next improvement has to come from the simulator.

## What the network does

If you plot the weakest climb the network will accept against altitude there are no zones to be seen. What comes out is nearly a straight line: the higher you are the pickier you should be. Around midday the network takes nearly anything near the ground. Halfway up it wants about 0.8 m/s and near the top it leaves anything under 1.7 m/s. Later in the day the whole line shifts and at 15:00 solar time the network takes everything in the bottom half.

Since most pilots do not have a neural network in their head I also made a version for humans. I call it the **sliding scale** and it compares every climb to a typical climb of that day:

* **A quarter of the way up**: take nearly anything.
* **Halfway**: take a climb if it is more than half of a typical one.
* **Three quarters up**: only take a typical climb or better.
* **Near the ceiling**: only take a climb that is a third better than typical.
* **From 13:30 solar time**: get less picky. Two hours later you take everything.

**Solar time** is the time according to the sun, where noon is when the sun is at its highest. Your watch will generally disagree. In Bulgaria in summer 13:30 solar time is almost three in the afternoon.

The sliding scale gets a median of 94.2 km. That is most of what the network manages and well above the tuned three zones. However the price is paid on the bad days, as 10.0% of its flights end under 30 km against 6.6% for the network.
