# Building a better model of thermals

In an earlier post, I trained a neural network to make cross-country decisions in a simulated sky. It did well, but the sky it learned in was very simple: thermals of random strength, at random distances, all topping out at the same height. A strategy is only as good as the world it was trained in, so before going further I wanted to make that world more realistic.

It helps to start with where the energy comes from. Averaged over a full day in summer, the sun delivers a few hundred watts to each square metre of ground at southern European latitudes. Most of that is radiated back or goes into evaporating water. What remains warms the air near the surface, and once a parcel of that air is warmer than its surroundings, it starts to rise.

The amounts involved are surprisingly large. A thermal with a radius of 100 metres, climbing at three metres per second, moves close to a hundred thousand cubic metres of air every second. If that air is only half a degree warmer than what surrounds it, the column carries tens of megawatts of heat. A hundred pilots circling in it make no measurable difference. We are, energetically speaking, a rounding error.

To replace my invented numbers with real ones, I used a large collection of public tracklogs. Each is a GPS recording of a flight, with position and altitude every second or so. I smoothed out the noise, then split each flight into three kinds of segment: climbs, where the pilot circles and gains height; glides, where the pilot covers distance; and everything else, which is mostly searching.

Before looking at the results, it's worth being honest about what this data can't show. Every tracklog comes from someone who looked at the forecast, decided it was good enough, and then considered the flight worth uploading. Bad days are underrepresented, and so are bad flights. Most of the data also comes from the Alps. What follows describes the thermals that European pilots choose to fly in, not thermals in general.

The first question was whether climb rates have changed over the years. Wings have improved a lot since 2000, and it would be reasonable to expect that to show up. It doesn't. The average climb has stayed remarkably flat for more than two decades. Better gliders seem to help pilots between thermals more than inside them.

Season matters, though less than I expected. Climbs are strongest in late spring and early summer, then ease off slightly in July and August, probably because the air mass becomes more stable. The winter figures look better than they should, since only pilots who actually found lift appear in them.

The distance between thermals was the biggest surprise. I assumed that on stronger days, thermals would be closer together. The data shows the opposite: stronger climbs go with longer glides. The likely explanation is behaviour rather than physics. When pilots expect a good climb ahead, they skip the mediocre ones along the way. What I'm measuring is not the distance between thermals but the distance between the thermals pilots choose to use.

Within a single climb, the pattern is clear. Lift is weakest near the bottom, where the thermal is still organising itself, strongest in the middle, and fades again near the top. Pilots know this in theory, but the data suggests that many of us stay too long. The last hundred metres of a climb often take twice as long as the hundred before them. That time would usually be better spent gliding.

The maximum altitude of a flight depends mostly on where it takes place, and after that on the strength of the climbs. Up to about 1.5 metres per second, stronger climbs mean higher flights. Beyond that, the relationship reverses. The strongest climbs often occur beneath an inversion, a layer of warm air that acts as a lid.

Putting this together gives a model with four parts: a distribution for the distance between climbs, a strength that varies with season and time of day, a profile for how lift changes with height, and a ceiling that depends on climb strength. It's still a simplification. There's no wind, no terrain, and no sense of place. But every number in it now comes from real flights, and that alone makes it a much better place to train a pilot.
