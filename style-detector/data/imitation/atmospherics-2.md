# A thermal is not a cylinder

In the simulator that I used so far a thermal is a column with a radius of 100 meters. Inside of the column you go up and outside you don't. Any pilot that has ever fallen out of the side of one will be able to tell you that this is not how it works. In this post I will try to come up with something a little better, without having to rent a supercomputer.

Let us start with the **shape**. Measurements from sailplanes going back to the seventies show that the vertical speed is highest in the core and drops off towards the edge in a way that looks suspiciously like a bell curve. Just outside of the edge the air tends to go down, this is the air that has to make room for what is going up. For a radius $r$ and a core strength $w_0$ we could write this as:

$$
w(r) = w_0 \cdot e^{-(r/R)^2}
$$

This has a practical consequence. A paraglider that is turning has a radius of maybe 20 to 30 meters, so that in a narrow thermal the pilot never experiences the full strength of the core. What your instrument shows is always an average over the circle you are flying. If the core is small you have to bank more, and banking more increases your sink, so there is an optimal angle that depends on the size of the thermal. For the numbers I tried it was usually somewhere around 30 degrees.

The second part is **height**. Near the ground a thermal is weak and broken because it is still being assembled from lots of smaller bubbles. It reaches its maximum strength about a third of the way up and then slowly loses it again while mixing with the air around it. There is a well known formula for this by Lenschow that only requires the height of the convective layer and the amount of heat coming from the ground. I was pleasantly surprised by how well it matches the climbs in my own flights, given that it was developed by measuring over the ocean with a large airplane.

Then there is **drift**. A thermal leans with the wind, although not as much as you would expect because the air in it carries its own momentum. To keep things simple I have let the entire column move at the average wind speed. It is wrong but at least it is wrong in a consistent manner.

With all of this in place the simulated climbs start to look a lot like real ones. They take longer, they are less regular and pilots lose the thermal near the top, where it gets wide and weak. Whether it also changes the optimal strategy is something for next time.
