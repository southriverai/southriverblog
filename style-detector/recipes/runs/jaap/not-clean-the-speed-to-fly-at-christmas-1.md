# The speed to fly at Christmas

## Where we left off

Last year I trained a small neural network to fly a paraglider and wrote about it in [the speed to fly in 2026](/posts/the-speed-to-fly-in-2026). It beat every strategy I could think of but it did so in a very poor model of the atmosphere. Since then I have built a better model from [19 million logged climbs](/posts/a-slightly-more-advanced-model-for-paragliding-atmospherics). So the obvious thing to do is to put the two together and see if there is a better strategy to be found. There is and it flies about 10% further than the best three zones strategy.

## A sky with a sunset in it

In the old simulator every day was the same. The ceiling was at 1000 meters and after six hours somebody turned off the sun. In the new one the date sets the average climb. Climbs are strongest around noon and then they fade. A thermal is also no longer the same all the way up because it is slow near the ground and fastest in the middle and slow again near the top. On half of the days the ceiling is below about 1450 meters and the thermals are on average 1.75 km apart.

Every 30 seconds the pilot has to decide whether to keep climbing or to leave at **full bar**, which means with the speedbar fully pressed. The wing then does 10 m/s forward and 1 m/s down. Two numbers in all of this are guesses of mine. I put the spread between thermals at 50% and the spread between days at 30%.

## Buying distance with height

This wing has a glide ratio of 10 so each meter you climb is worth 10 meters of distance and it does not matter when or where you climbed it. If you want to fly further you have to climb more meters before the day ends. A slow climb is expensive because you pay for it with the good part of the day. Leaving is a bet on the next thermal and the stake is your height.

This also makes the training easier. Instead of waiting for the end of the flight I reward the network for every meter it climbs. It flew 230 thousand flights and made 63 million decisions and that took under fifteen minutes on an ordinary processor. I suspect it now has rather more airtime than I do.

## Ten thousand days of flying

All strategies flew the same 10,000 days and none of those days were used in training.

| Strategy | Median distance (km) | Flights under 30 km |
| :---- | :---- | :---- |
| Always thermal | 72.6 | 6.0% |
| Three zones (tuned) | 86.9 | 7.2% |
| Network of 2026 | 85.6 | 13.9% |
| **New network** | **95.8** | 6.6% |

My old network does poorly here and it bombs out a lot, but I did not retrain it and the poor thing had never seen a sunset.

I also wanted to know how much there is left to gain so I built a cheater who knows exactly how strong the day is. On an average 15 July the cheater flies a median of 110.6 km and the network gets to 109.5 km on that same day. That is not much of a reward for cheating. The next improvement will have to come from the simulator.

## What to do with your own thumbs

The network does not use any zones. What it learned is nearly a straight line and the higher you are the pickier you should be. Around midday it takes nearly anything near the ground and halfway up it wants about 0.8 m/s. Near the top it leaves anything under 1.7 m/s. At 15:00 solar time it takes everything in the bottom half.

Most of us do not fly with a neural network so I made a version for humans and called it the **sliding scale**:

* **A quarter of the way up**: take nearly anything.
* **Halfway**: take a thermal if it gives you more than half of a typical climb.
* **Three quarters up**: take only a typical climb or better.
* **Near the ceiling**: take only what is a third better than typical.
* **From 13:30 solar time**: get less picky and two hours later take everything.

The sliding scale gets a median of 94.2 km, which is close to the network for something you can remember in the air. It does land early more often and 10.0% of its flights stay under 30 km. Do mind that these are solar times. In Bulgaria in summer 13:30 is almost three in the afternoon so there is perhaps time for lunch before you have to lower your standards.
