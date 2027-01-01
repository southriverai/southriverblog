Title: The speed to fly at Christmas
First person: Jaap.

1. Starting point
- last year Jaap trained a small neural network to fly a paraglider: [the speed to fly in 2026](/posts/the-speed-to-fly-in-2026); it beat every strategy Jaap could think of, in a very poor model of the atmosphere
- since then a better model, from [19 million logged climbs](/posts/a-slightly-more-advanced-model-for-paragliding-atmospherics)
- question: put together, is there a better strategy? yes, about 10% further than the best three zones strategy
2. The new simulator
- old one: every day the same, ceiling 1000 meters, sun off after six hours
- new one: the date sets the average climb; climbs are strongest around noon and fade; thermals are slow near the ground, fastest in the middle, slow near the top
- half of the days the ceiling is below about 1450 meters; thermals on average 1.75 km apart
- pilot decides every 30 seconds: keep climbing or leave at full bar (speedbar fully pressed)
- wing: 10 m/s forward and 1 m/s down
- two guesses: 50% spread between thermals, 30% between days
3. Meters and seconds
- glide ratio 10: each meter climbed is 10 meters of distance, no matter when or where
- so fly further = climb more meters before the day ends; a slow climb costs the good part of the day; leaving is a bet on the next thermal, the stake is height
- training: rewarded for every meter climbed instead of at the end of the flight; 230 thousand flights, 63 million decisions, under fifteen minutes on an ordinary processor
4. Results
- all strategies flew the same 10,000 days, none used in training
- median distance: always thermal 72.6 km, three zones tuned 86.9 km, network of 2026 85.6 km, new network 95.8 km
- flights under 30 km: always thermal 6.0%, three zones tuned 7.2%, network of 2026 13.9%, new network 6.6%
- old network was not retrained, it had never seen a sunset
- a cheater who knows exactly how strong the day is: median 110.6 km on an average 15 July, the network 109.5 km on that day; so the next improvement has to come from the simulator
5. What it learned
- no zones: nearly a straight line, the higher you are the pickier
- around midday: takes nearly anything near the ground, wants about 0.8 m/s halfway up, leaves anything under 1.7 m/s near the top
- at 15:00 solar time it takes everything in the bottom half
- version for humans, the **sliding scale**: a quarter of the way up take nearly anything; halfway take more than half of a typical climb; three quarters up only a typical climb or better; near the ceiling only a third better than typical; from 13:30 solar time get less picky, two hours later take everything
- the sliding scale gets a median of 94.2 km, with 10.0% of flights under 30 km
- solar time: in Bulgaria in summer 13:30 is almost three in the afternoon
