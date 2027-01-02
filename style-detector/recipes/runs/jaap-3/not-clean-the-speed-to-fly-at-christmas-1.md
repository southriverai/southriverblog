# The speed to fly at Christmas

## Where we left off

Last year I trained a small neural network to fly a paraglider in [the speed to fly in 2026](/posts/the-speed-to-fly-in-2026). It beat every strategy I could think of but it did so in a very poor model of the atmosphere. Since then I have built a better one out of [19 million logged climbs](/posts/a-slightly-more-advanced-model-for-paragliding-atmospherics) and the obvious question is if there is still a better strategy to be found once you put the two together. There is, and it will get you about 10% further than the best three zones strategy.

## A day with a beginning and an end

In my old simulator every day was the same. The ceiling was always at 1000 meters and after six hours somebody turned off the sun. In the new one the date determines how strong the average climb is, climbs are strongest around noon and then slowly fade. Within a thermal you also climb slowly near the ground, fastest in the middle and slowly again near the top. On half of the days the ceiling is below about 1450 meters and the average distance between thermals is 1.75 km.

Every 30 seconds the pilot can either keep climbing or leave at **full bar** (speedbar fully pressed). My simulated wing does 10 m/s forward and 1 m/s down. Two of the parameters are guesses, I assume a spread of 50% in strength between thermals and 30% between days because I had nothing better to base them on.

## Everything is height

With a glide ratio of 10 every meter you climb is worth 10 meters of distance, no matter when or where you climbed it. This simplifies the problem a lot. Flying further just means collecting more meters of height before the day ends and your only real expense is time. If you stay in a slow climb you are spending the good part of the day on it. If you leave you are betting that the next thermal is better, with your current height as the stake.

It also makes for much easier training. Instead of waiting for the end of a flight to hear how well it did the network now gets a reward for every meter it climbs. Going through 230 thousand flights with 63 million decisions takes under fifteen minutes on an ordinary processor.

## Results

To compare them I had all strategies fly the same 10,000 days, none of which were used in training.

| Strategy | Median distance (km) | Flights under 30 km |
| :---- | :---- | :---- |
| Always thermal | 72.6 | 6.0% |
| Three zones, tuned | 86.9 | 7.2% |
| Network of 2026 | 85.6 | 13.9% |
| **New network** | **95.8** | 6.6% |

My old network does worse than a well tuned set of three zones and bombs out about twice as often. I did not retrain it for this, and since it comes from a world without evenings it has never seen a sunset.

How much further can we push this? To get some idea I built a cheater that knows exactly how strong the day is going to be. On an average 15 July the cheater has a median of 110.6 km and the network, which has to find out along the way like the rest of us, gets to 109.5 km. There is very little left to gain from smarter decisions in this simulator so any further improvement will have to come from making the simulator itself more realistic.

## What did it learn?

Not zones. If you plot the weakest climb it is willing to accept against altitude you get nearly a straight line, the higher you are the pickier you should be. Around midday it takes nearly anything close to the ground, wants about 0.8 m/s halfway up and near the top it will leave any climb under 1.7 m/s. Later in the day those requirements come down and by 15:00 solar time it accepts everything in the bottom half.

Since most of us don't have a neural network on our flight deck I made a version for humans, the **sliding scale**:

* **A quarter of the way up**: take nearly anything.
* **Halfway**: take a climb if it is more than half of a typical one.
* **Three quarters up**: only a typical climb or better.
* **Near the ceiling**: only if it is a third better than typical.

From 13:30 solar time you start getting less picky and two hours later you take everything. Mind that the sun doesn't care about our clocks, in a Bulgarian summer 13:30 solar time is almost three in the afternoon. Flying like this gets you a median of 94.2 km which is most of what the network can do, although with 10.0% of flights under 30 km you will be calling for retrieval a bit more often.
